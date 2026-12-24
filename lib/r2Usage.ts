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

function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function hmacSha256(key: string | Buffer, data: string): Buffer {
  return createHmac("sha256", key).update(data, "utf8").digest();
}

function getSigningKey(secretKey: string, dateStamp: string, region: string, service: string): Buffer {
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
  return encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
}

/**
 * Construit les en-têtes AWS Signature V4 pour une requête GET `ListObjectsV2` sur Cloudflare R2.
 */
export function buildR2ListObjectsRequest(
  creds: R2Credentials,
  continuationToken?: string,
  now: Date = new Date()
): { url: string; headers: Record<string, string> } {
  const host = `${creds.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${encodeRfc3986(creds.bucketName)}`;
  const region = "auto";
  const service = "s3";

  const params: [string, string][] = [["list-type", "2"]];
  if (continuationToken) {
    params.push(["continuation-token", continuationToken]);
  }
  params.sort((a, b) => a[0].localeCompare(b[0]));

  const canonicalQueryString = params
    .map(([k, v]) => `${encodeRfc3986(k)}=${encodeRfc3986(v)}`)
    .join("&");

  const { amzDate, dateStamp } = toAmzDate(now);
  const payloadHash = sha256Hex("");

  const canonicalHeaders =
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";

  const canonicalRequest = [
    "GET",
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

  const signingKey = getSigningKey(creds.secretAccessKey, dateStamp, region, service);
  const signature = createHmac("sha256", signingKey).update(stringToSign, "utf8").digest("hex");

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${creds.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    url: `https://${host}${canonicalUri}?${canonicalQueryString}`,
    headers: {
      Host: host,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      Authorization: authorization,
    },
  };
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
  const tokenMatch = xml.match(/<NextContinuationToken>([^<]+)<\/NextContinuationToken>/);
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
