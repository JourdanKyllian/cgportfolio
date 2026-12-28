import { createHash, createHmac } from "node:crypto";

export interface R2Credentials {
  readonly accountId: string;
  readonly accessKeyId: string;
  readonly secretAccessKey: string;
  readonly bucketName: string;
}

export interface R2BucketUsage {
  readonly usedBytes: number;
  readonly objectCount: number;
}

export function getR2CredentialsFromEnv(): R2Credentials | null {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucketName = process.env.R2_BUCKET_NAME?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
    return null;
  }

  return { accountId, accessKeyId, secretAccessKey, bucketName };
}

function sha256Hex(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

function hmacSha256(key: string | Buffer, data: string): Buffer {
  return createHmac("sha256", key).update(data, "utf8").digest();
}

function getSigningKey(
  secretKey: string,
  dateStamp: string,
  region: string,
  service: string
): Buffer {
  const kDate = hmacSha256(`AWS4${secretKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  return hmacSha256(kService, "aws4_request");
}

function toAmzDate(date: Date): { amzDate: string; dateStamp: string } {
  const iso = date.toISOString().replace(/[:-]|\.\d{3}/g, "");
  return {
    amzDate: iso,
    dateStamp: iso.slice(0, 8),
  };
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

function encodeObjectPath(key: string): string {
  return key
    .replace(/^\/+/, "")
    .split("/")
    .map((segment) => encodeRfc3986(segment))
    .join("/");
}

/**
 * Signe une requête S3/R2 générique (GET, PUT, DELETE) en AWS Signature V4.
 */
export function buildR2SignedRequest(params: {
  readonly creds: R2Credentials;
  readonly method: "GET" | "PUT" | "DELETE";
  readonly objectKey?: string;
  readonly query?: readonly [string, string][];
  readonly body?: Uint8Array;
  readonly extraHeaders?: Readonly<Record<string, string>>;
  readonly now?: Date;
}): { url: string; headers: Record<string, string> } {
  const {
    creds,
    method,
    objectKey,
    query = [],
    body,
    extraHeaders = {},
    now = new Date(),
  } = params;

  const host = `${creds.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = objectKey
    ? `/${encodeRfc3986(creds.bucketName)}/${encodeObjectPath(objectKey)}`
    : `/${encodeRfc3986(creds.bucketName)}`;
  const region = "auto";
  const service = "s3";

  const sortedQuery = [...query].sort((a, b) => a[0].localeCompare(b[0]));
  const canonicalQueryString = sortedQuery
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .join("&");

  const { amzDate, dateStamp } = toAmzDate(now);
  const payloadHash = sha256Hex(body ?? "");

  const headerMap = new Map<string, string>();
  headerMap.set("host", host);
  headerMap.set("x-amz-content-sha256", payloadHash);
  headerMap.set("x-amz-date", amzDate);
  for (const [k, v] of Object.entries(extraHeaders)) {
    headerMap.set(k.toLowerCase(), v.trim());
  }

  const sortedHeaderNames = Array.from(headerMap.keys()).sort();
  const canonicalHeaders = sortedHeaderNames
    .map((k) => `${k}:${headerMap.get(k)}\n`)
    .join("");
  const signedHeaders = sortedHeaderNames.join(";");

  const canonicalRequest = [
    method,
    canonicalUri,
    canonicalQueryString,
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const signingKey = getSigningKey(
    creds.secretAccessKey,
    dateStamp,
    region,
    service
  );
  const signature = createHmac("sha256", signingKey)
    .update(stringToSign, "utf8")
    .digest("hex");

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${creds.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const outHeaders: Record<string, string> = {
    Host: host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
    Authorization: authorization,
    ...extraHeaders,
  };

  const url = canonicalQueryString
    ? `https://${host}${canonicalUri}?${canonicalQueryString}`
    : `https://${host}${canonicalUri}`;

  return { url, headers: outHeaders };
}

/**
 * Construit les en-têtes AWS Signature V4 pour une requête GET `ListObjectsV2` sur Cloudflare R2.
 */
export function buildR2ListObjectsRequest(
  creds: R2Credentials,
  continuationToken?: string,
  now: Date = new Date()
): { url: string; headers: Record<string, string> } {
  const query: [string, string][] = [["list-type", "2"]];
  if (continuationToken) {
    query.push(["continuation-token", continuationToken]);
  }
  return buildR2SignedRequest({ creds, method: "GET", query, now });
}

/**
 * Extrait la somme des tailles (en octets SI), le nombre d'objets et le jeton de pagination
 * d'une réponse XML `ListObjectsV2`.
 */
export function parseListObjectsV2Xml(xml: string): {
  bytes: number;
  count: number;
  isTruncated: boolean;
  nextToken?: string;
} {
  const sizeMatches = xml.matchAll(/<Size>(\d+)<\/Size>/g);
  let bytes = 0;
  let count = 0;
  for (const match of sizeMatches) {
    bytes += Number(match[1]);
    count += 1;
  }

  const isTruncated = /<IsTruncated>\s*true\s*<\/IsTruncated>/i.test(xml);
  const tokenMatch = xml.match(
    /<NextContinuationToken>([^<]+)<\/NextContinuationToken>/
  );
  const nextToken = tokenMatch?.[1]?.trim() || undefined;

  return { bytes, count, isTruncated, nextToken };
}

/**
 * Interroge réellement le bucket Cloudflare R2 (avec gestion de pagination)
 * pour calculer l'espace total utilisé en octets SI.
 */
export async function fetchR2BucketUsage(
  creds: R2Credentials,
  fetchImpl: typeof fetch = fetch
): Promise<R2BucketUsage> {
  let usedBytes = 0;
  let objectCount = 0;
  let continuationToken: string | undefined;
  let pages = 0;
  const maxPages = 100;

  while (pages < maxPages) {
    pages += 1;
    const { url, headers } = buildR2ListObjectsRequest(creds, continuationToken);
    const res = await fetchImpl(url, {
      method: "GET",
      headers,
      cache: "no-store",
    });

    if (!res.ok) {
      throw new Error(`Cloudflare R2 HTTP ${res.status}`);
    }

    const xml = await res.text();
    const parsed = parseListObjectsV2Xml(xml);
    usedBytes += parsed.bytes;
    objectCount += parsed.count;

    if (!parsed.isTruncated || !parsed.nextToken) {
      break;
    }
    continuationToken = parsed.nextToken;
  }

  return { usedBytes, objectCount };
}

/**
 * Liste les objets d'un préfixe donné (ex. "hero/") dans le bucket Cloudflare R2
 * afin de pouvoir supprimer proprement les anciens fichiers remplacés.
 */
export async function listR2ObjectsByPrefix(
  creds: R2Credentials,
  prefix: string,
  fetchImpl: typeof fetch = fetch
): Promise<Array<{ key: string; size: number }>> {
  const results: Array<{ key: string; size: number }> = [];
  let continuationToken: string | undefined;
  let pages = 0;
  const maxPages = 50;

  while (pages < maxPages) {
    pages += 1;
    const query: [string, string][] = [
      ["list-type", "2"],
      ["prefix", prefix],
    ];
    if (continuationToken) {
      query.push(["continuation-token", continuationToken]);
    }
    const { url, headers } = buildR2SignedRequest({
      creds,
      method: "GET",
      query,
    });
    const res = await fetchImpl(url, {
      method: "GET",
      headers,
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Cloudflare R2 list HTTP ${res.status}`);
    }

    const xml = await res.text();
    const contentBlocks = xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g);
    for (const block of contentBlocks) {
      const inner = block[1];
      const keyMatch = inner.match(/<Key>([^<]+)<\/Key>/);
      const sizeMatch = inner.match(/<Size>(\d+)<\/Size>/);
      const key = keyMatch?.[1]?.trim();
      if (key) {
        results.push({ key, size: Number(sizeMatch?.[1] ?? 0) });
      }
    }

    const isTruncated = /<IsTruncated>\s*true\s*<\/IsTruncated>/i.test(xml);
    const tokenMatch = xml.match(
      /<NextContinuationToken>([^<]+)<\/NextContinuationToken>/
    );
    const nextToken = tokenMatch?.[1]?.trim();
    if (!isTruncated || !nextToken) {
      break;
    }
    continuationToken = nextToken;
  }

  return results;
}

/**
 * Téléverse un fichier (octets bruts) vers le bucket Cloudflare R2.
 */
export async function uploadObjectToR2(params: {
  readonly creds: R2Credentials;
  readonly objectKey: string;
  readonly body: Uint8Array;
  readonly contentType: string;
  readonly cacheControl?: string;
  readonly fetchImpl?: typeof fetch;
}): Promise<void> {
  const {
    creds,
    objectKey,
    body,
    contentType,
    cacheControl = "public, max-age=31536000, immutable",
    fetchImpl = fetch,
  } = params;

  const { url, headers } = buildR2SignedRequest({
    creds,
    method: "PUT",
    objectKey,
    body,
    extraHeaders: {
      "Content-Type": contentType,
      "Cache-Control": cacheControl,
    },
  });

  const res = await fetchImpl(url, {
    method: "PUT",
    headers,
    body: Buffer.from(body),
  });

  if (!res.ok) {
    throw new Error(`Cloudflare R2 upload HTTP ${res.status}`);
  }
}

/**
 * Supprime un objet du bucket Cloudflare R2.
 */
export async function deleteObjectFromR2(params: {
  readonly creds: R2Credentials;
  readonly objectKey: string;
  readonly fetchImpl?: typeof fetch;
}): Promise<void> {
  const { creds, objectKey, fetchImpl = fetch } = params;

  const { url, headers } = buildR2SignedRequest({
    creds,
    method: "DELETE",
    objectKey,
  });

  const res = await fetchImpl(url, {
    method: "DELETE",
    headers,
  });

  if (!res.ok && res.status !== 404) {
    throw new Error(`Cloudflare R2 delete HTTP ${res.status}`);
  }
}
