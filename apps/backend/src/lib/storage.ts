import '../env.js';
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const s3 = new S3Client({
  endpoint: process.env.S3_ENDPOINT,
  region: process.env.S3_REGION ?? 'auto',
  credentials: process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY
    ? {
        accessKeyId: process.env.S3_ACCESS_KEY_ID,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
      }
    : undefined,
  forcePathStyle: true,
});

const bucket = process.env.S3_BUCKET ?? '';

export async function createPresignedUploadUrl({
  key,
  contentType,
  expiresIn = 900,
  maxBytes,
}: {
  key: string;
  contentType: string;
  expiresIn?: number;
  maxBytes?: number;
}) {
  if (!bucket) throw new Error('S3_BUCKET is not set.');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(contentType)) {
    throw new Error('Unsupported media content type.');
  }
  if (maxBytes !== undefined && (!Number.isInteger(maxBytes) || maxBytes <= 0 || maxBytes > 10 * 1024 * 1024)) {
    throw new Error('Invalid upload size limit.');
  }
  return getSignedUrl(
    s3,
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
      Metadata: maxBytes === undefined ? undefined : { 'max-byte-length': String(maxBytes) },
    }),
    { expiresIn },
  );
}

export async function createPresignedReadUrl({
  key,
  expiresIn = 900,
}: {
  key: string;
  expiresIn?: number;
}) {
  if (!bucket) throw new Error('S3_BUCKET is not set.');
  return getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: bucket, Key: key }),
    { expiresIn },
  );
}

export async function headStoredObject(key: string) {
  if (!bucket) throw new Error('S3_BUCKET is not set.');
  return s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
}

export async function deleteStoredObject(key: string) {
  if (!bucket) throw new Error('S3_BUCKET is not set.');
  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export async function listStoredObjectKeys(prefix: string) {
  if (!bucket) throw new Error('S3_BUCKET is not set.');
  const keys: string[] = [];
  let continuationToken: string | undefined;
  do {
    const page = await s3.send(new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: prefix,
      ContinuationToken: continuationToken,
    }));
    for (const object of page.Contents ?? []) {
      if (object.Key) keys.push(object.Key);
    }
    continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (continuationToken);
  return keys;
}
