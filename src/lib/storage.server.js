import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { serverEnv } from "./env.server.js";

let client;

function storageConfig() {
  const { S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_BASE_URL } = serverEnv;
  if (!S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY || !S3_PUBLIC_BASE_URL) return null;
  let publicBase;
  try {
    publicBase = new URL(S3_PUBLIC_BASE_URL);
  } catch {
    return null;
  }
  if (publicBase.protocol !== "https:") return null;
  return {
    bucket: S3_BUCKET,
    publicBase: publicBase.href.endsWith("/") ? publicBase : new URL(`${publicBase.href}/`),
  };
}

function s3Client() {
  if (client) return client;
  const config = storageConfig();
  if (!config) return null;
  client = new S3Client({
    region: serverEnv.S3_REGION || "auto",
    ...(serverEnv.S3_ENDPOINT ? { endpoint: serverEnv.S3_ENDPOINT, forcePathStyle: true } : {}),
    credentials: {
      accessKeyId: serverEnv.S3_ACCESS_KEY_ID,
      secretAccessKey: serverEnv.S3_SECRET_ACCESS_KEY,
    },
  });
  return client;
}

export function isStorageConfigured() {
  return !!storageConfig() && !!s3Client();
}

export function publicMediaUrl(key) {
  const config = storageConfig();
  if (!config) throw new Error("S3-compatible storage is not configured");
  return new URL(key.split("/").map(encodeURIComponent).join("/"), config.publicBase).href;
}

export async function createUploadUrl(key, contentType) {
  const config = storageConfig();
  const s3 = s3Client();
  if (!config || !s3) throw new Error("S3-compatible storage is not configured");
  const command = new PutObjectCommand({
    Bucket: config.bucket,
    Key: key,
    ContentType: contentType,
  });
  return getSignedUrl(s3, command, { expiresIn: 300 });
}

export async function deleteStoredMedia(key) {
  const config = storageConfig();
  const s3 = s3Client();
  if (!config || !s3) throw new Error("S3-compatible storage is not configured");
  await s3.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
}

export function mediaKeyFromPublicUrl(value) {
  const config = storageConfig();
  if (!config || typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.origin !== new URL(config.publicBase).origin) return null;
    const basePath = new URL(config.publicBase).pathname;
    if (!url.pathname.startsWith(basePath)) return null;
    return url.pathname.slice(basePath.length).split("/").map(decodeURIComponent).join("/");
  } catch {
    return null;
  }
}
