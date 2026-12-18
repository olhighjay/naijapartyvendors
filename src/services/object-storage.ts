/**
 * Optional S3-compatible object storage (Tigris / R2 / B2).
 * When unset, uploads stay on local disk under `uploads/`.
 *
 * Public bucket: set S3_PUBLIC_BASE_URL → storagePath is an absolute CDN URL.
 * Private bucket (no card / public blocked): omit S3_PUBLIC_BASE_URL →
 * storagePath is `/api/media/{key}` and that route redirects to a signed GET URL.
 */
import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export type ObjectPutInput = {
  key: string;
  body: Buffer;
  contentType: string;
};

/** App route prefix used when the bucket is private. */
export const MEDIA_API_PREFIX = "/api/media";

function env(name: string) {
  return process.env[name]?.trim() || "";
}

export function isObjectStorageEnabled() {
  return Boolean(
    env("S3_BUCKET") &&
      env("S3_ACCESS_KEY_ID") &&
      env("S3_SECRET_ACCESS_KEY") &&
      env("S3_ENDPOINT"),
  );
}

/** True when objects are not world-readable and must be signed. */
export function isPrivateObjectStorage() {
  return isObjectStorageEnabled() && !env("S3_PUBLIC_BASE_URL");
}

let client: S3Client | null = null;

function getClient() {
  if (!isObjectStorageEnabled()) {
    throw new Error("Object storage is not configured.");
  }
  if (!client) {
    client = new S3Client({
      region: env("S3_REGION") || "auto",
      endpoint: env("S3_ENDPOINT"),
      credentials: {
        accessKeyId: env("S3_ACCESS_KEY_ID"),
        secretAccessKey: env("S3_SECRET_ACCESS_KEY"),
      },
      forcePathStyle: true,
    });
  }
  return client;
}

function bucket() {
  return env("S3_BUCKET");
}

function publicBaseUrl() {
  return env("S3_PUBLIC_BASE_URL").replace(/\/+$/, "");
}

export function publicUrlForKey(key: string) {
  const clean = key.replace(/^\/+/, "");
  const base = publicBaseUrl();
  if (base) return `${base}/${clean}`;
  return `${MEDIA_API_PREFIX}/${clean}`;
}

/** Map a stored path/URL back to an object key, or null. */
export function objectKeyFromStoragePath(storagePath: string): string | null {
  if (!isObjectStorageEnabled()) return null;

  if (storagePath.startsWith(`${MEDIA_API_PREFIX}/`)) {
    const key = storagePath.slice(MEDIA_API_PREFIX.length + 1).replace(/^\/+/, "");
    return key || null;
  }

  const base = publicBaseUrl();
  if (base && (storagePath.startsWith(base + "/") || storagePath === base)) {
    const key = storagePath.slice(base.length).replace(/^\/+/, "");
    return key || null;
  }

  return null;
}

export async function putObject(input: ObjectPutInput) {
  await getClient().send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType,
    }),
  );
  return publicUrlForKey(input.key);
}

export async function getSignedObjectUrl(key: string, expiresInSeconds = 60 * 60) {
  return getSignedUrl(
    getClient(),
    new GetObjectCommand({
      Bucket: bucket(),
      Key: key,
    }),
    { expiresIn: expiresInSeconds },
  );
}

/** Download object bytes (used for crawler-friendly Open Graph images). */
export async function getObjectBytes(
  key: string,
): Promise<{ bytes: Buffer; contentType: string } | null> {
  try {
    const result = await getClient().send(
      new GetObjectCommand({
        Bucket: bucket(),
        Key: key,
      }),
    );
    if (!result.Body) return null;
    const bytes = Buffer.from(await result.Body.transformToByteArray());
    return {
      bytes,
      contentType: result.ContentType || "application/octet-stream",
    };
  } catch (err) {
    console.error(err);
    return null;
  }
}

export async function deleteObjectByKey(key: string) {
  await getClient()
    .send(
      new DeleteObjectCommand({
        Bucket: bucket(),
        Key: key,
      }),
    )
    .catch(() => undefined);
}

export async function deleteObjectsByPrefix(prefix: string) {
  if (!isObjectStorageEnabled()) return;
  const s3 = getClient();
  let continuationToken: string | undefined;

  do {
    const listed = await s3.send(
      new ListObjectsV2Command({
        Bucket: bucket(),
        Prefix: prefix.replace(/^\/+/, ""),
        ContinuationToken: continuationToken,
      }),
    );
    const keys = (listed.Contents ?? [])
      .map((item) => item.Key)
      .filter((key): key is string => Boolean(key));
    if (keys.length > 0) {
      await s3.send(
        new DeleteObjectsCommand({
          Bucket: bucket(),
          Delete: {
            Objects: keys.map((Key) => ({ Key })),
            Quiet: true,
          },
        }),
      );
    }
    continuationToken = listed.IsTruncated
      ? listed.NextContinuationToken
      : undefined;
  } while (continuationToken);
}
