import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/admin/r2-usage/route";
import {
  buildR2ListObjectsRequest,
  deleteObjectFromR2,
  fetchR2BucketUsage,
  getR2CredentialsFromEnv,
  parseListObjectsV2Xml,
  uploadObjectToR2,
} from "@/lib/r2Usage";

const ORIGINAL_ENV = { ...process.env };

function clearR2Env() {
  delete process.env.R2_ACCOUNT_ID;
  delete process.env.R2_ACCESS_KEY_ID;
  delete process.env.R2_SECRET_ACCESS_KEY;
  delete process.env.R2_BUCKET_NAME;
}

function setR2Env() {
  process.env.R2_ACCOUNT_ID = "acc123";
  process.env.R2_ACCESS_KEY_ID = "key123";
  process.env.R2_SECRET_ACCESS_KEY = "secret123";
  process.env.R2_BUCKET_NAME = "cg-media";
}

describe("r2Usage & route /api/admin/r2-usage", () => {
  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.restoreAllMocks();
  });

  it("construit une requête ListObjectsV2 signée AWS4-HMAC-SHA256", () => {
    const req = buildR2ListObjectsRequest(
      {
        accountId: "acc123",
        accessKeyId: "key123",
        secretAccessKey: "secret123",
        bucketName: "cg-media",
      },
      "tok/1==",
      new Date("2026-12-24T12:00:00.000Z")
    );

    expect(req.url).toBe(
      "https://acc123.r2.cloudflarestorage.com/cg-media?continuation-token=tok%2F1%3D%3D&list-type=2"
    );
    expect(req.headers.Authorization).toContain("AWS4-HMAC-SHA256 Credential=key123/20261224/auto/s3/aws4_request");
    expect(req.headers["x-amz-date"]).toBe("20261224T120000Z");
  });

  it("parse une réponse XML ListObjectsV2 paginée", () => {
    const xml = `
      <ListBucketResult>
        <IsTruncated>true</IsTruncated>
        <NextContinuationToken>abc123</NextContinuationToken>
        <Contents><Key>a.webp</Key><Size>1200</Size></Contents>
        <Contents><Key>b.webp</Key><Size>800</Size></Contents>
      </ListBucketResult>
    `;
    expect(parseListObjectsV2Xml(xml)).toEqual({
      bytes: 2000,
      count: 2,
      isTruncated: true,
      nextToken: "abc123",
    });
  });

  it("additionne plusieurs pages de réponses R2", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          `<ListBucketResult><IsTruncated>true</IsTruncated><NextContinuationToken>p2</NextContinuationToken><Contents><Size>1000</Size></Contents></ListBucketResult>`,
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          `<ListBucketResult><IsTruncated>false</IsTruncated><Contents><Size>2500</Size></Contents></ListBucketResult>`,
          { status: 200 }
        )
      );

    const usage = await fetchR2BucketUsage(
      {
        accountId: "acc123",
        accessKeyId: "key123",
        secretAccessKey: "secret123",
        bucketName: "cg-media",
      },
      fetchMock
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(usage).toEqual({ usedBytes: 3500, objectCount: 2 });
  });

  it("lève une erreur si R2 renvoie un statut non-2xx", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("Forbidden", { status: 403 }));

    await expect(
      fetchR2BucketUsage(
        {
          accountId: "acc123",
          accessKeyId: "key123",
          secretAccessKey: "secret123",
          bucketName: "cg-media",
        },
        fetchMock
      )
    ).rejects.toThrow("Cloudflare R2 HTTP 403");
  });

  it("renvoie mode=preview et 0 octet si les variables R2 sont absentes", async () => {
    clearR2Env();
    const res = await GET();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body).toEqual({
      usedBytes: 0,
      limitBytes: 10_000_000_000,
      objectCount: 0,
      mode: "preview",
    });
  });

  it("renvoie le vrai comptage si R2 est configuré", async () => {
    setR2Env();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        `<ListBucketResult><IsTruncated>false</IsTruncated><Contents><Size>420000</Size></Contents><Contents><Size>80000</Size></Contents></ListBucketResult>`,
        { status: 200 }
      )
    );

    const res = await GET();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body).toEqual({
      usedBytes: 500_000,
      limitBytes: 10_000_000_000,
      objectCount: 2,
      mode: "configured",
    });
  });

  it("renvoie 502 si Cloudflare R2 échoue", async () => {
    setR2Env();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response("Unauthorized", { status: 401 })
    );

    const res = await GET();
    const body = await res.json();
    expect(res.status).toBe(502);
    expect(body.mode).toBe("error");
    expect(body.usedBytes).toBe(0);
  });

  it("retourne les identifiants R2 ou null si incomplets", () => {
    clearR2Env();
    expect(getR2CredentialsFromEnv()).toBeNull();
    setR2Env();
    expect(getR2CredentialsFromEnv()).toEqual({
      accountId: "acc123",
      accessKeyId: "key123",
      secretAccessKey: "secret123",
      bucketName: "cg-media",
    });
  });

  it("upload et supprime un objet sur Cloudflare R2 avec gestion d'erreur", async () => {
    const creds = {
      accountId: "acc123",
      accessKeyId: "key123",
      secretAccessKey: "secret123",
      bucketName: "cg-media",
    };

    const okFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 404 }));

    await expect(
      uploadObjectToR2({
        creds,
        objectKey: "portfolio/photo 1.webp",
        body: new Uint8Array([1, 2, 3]),
        contentType: "image/webp",
        fetchImpl: okFetch,
      })
    ).resolves.toBeUndefined();

    await expect(
      deleteObjectFromR2({
        creds,
        objectKey: "portfolio/photo 1.webp",
        fetchImpl: okFetch,
      })
    ).resolves.toBeUndefined();

    const failFetch = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("Err", { status: 500 }))
      .mockResolvedValueOnce(new Response("Err", { status: 500 }));

    await expect(
      uploadObjectToR2({
        creds,
        objectKey: "portfolio/bad.webp",
        body: new Uint8Array([1]),
        contentType: "image/webp",
        fetchImpl: failFetch,
      })
    ).rejects.toThrow("Cloudflare R2 upload HTTP 500");

    await expect(
      deleteObjectFromR2({
        creds,
        objectKey: "portfolio/bad.webp",
        fetchImpl: failFetch,
      })
    ).rejects.toThrow("Cloudflare R2 delete HTTP 500");
  });
});
