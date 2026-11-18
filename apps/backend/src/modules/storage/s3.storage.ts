import { createReadStream, createWriteStream } from "node:fs";
import { stat } from "node:fs/promises";
import type { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import {
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { clampExpiry, type ObjectInfo, type Storage } from "./storage";

export interface S3StorageOptions {
  endpoint?: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  forcePathStyle: boolean;
  publicUrl: string;
}

/** S3-compatible driver: MinIO in development, Cloudflare R2 or AWS S3 in production. */
export class S3Storage implements Storage {
  private readonly s3: S3Client;
  private readonly bucket: string;

  constructor(private readonly o: S3StorageOptions) {
    this.bucket = o.bucket;
    this.s3 = new S3Client({
      endpoint: o.endpoint,
      region: o.region,
      forcePathStyle: o.forcePathStyle,
      credentials: { accessKeyId: o.accessKeyId, secretAccessKey: o.secretAccessKey },
    });
  }

  async createUpload({ key, contentType, maxBytes, expiresInSec }: Parameters<Storage["createUpload"]>[0]) {
    const expires = clampExpiry(expiresInSec, 15 * 60);
    // A presigned POST (unlike a presigned PUT) lets the signature enforce the size range and content type.
    const { url, fields } = await createPresignedPost(this.s3, {
      Bucket: this.bucket,
      Key: key,
      Conditions: [
        ["content-length-range", 1, maxBytes],
        ["eq", "$Content-Type", contentType],
      ],
      Fields: { "Content-Type": contentType },
      Expires: expires,
    });
    return { url, fields, key, maxBytes, expiresAt: new Date(Date.now() + expires * 1000).toISOString() };
  }

  async createDownloadUrl({ key, filename, expiresInSec }: Parameters<Storage["createDownloadUrl"]>[0]) {
    const expires = clampExpiry(expiresInSec, 5 * 60);
    const url = await getSignedUrl(
      this.s3,
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ResponseContentDisposition: filename ? `attachment; filename="${filename.replace(/[^\w.-]+/g, "_")}"` : undefined,
      }),
      { expiresIn: expires },
    );
    return { url, expiresAt: new Date(Date.now() + expires * 1000).toISOString() };
  }

  publicUrl(key: string) {
    return `${this.o.publicUrl}/${key.split("/").map(encodeURIComponent).join("/")}`;
  }

  async head(key: string): Promise<ObjectInfo | null> {
    try {
      const r = await this.s3.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
      return { size: r.ContentLength ?? 0, contentType: r.ContentType };
    } catch (err) {
      const status = (err as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
      if (status === 404 || (err as Error).name === "NotFound") return null;
      throw err;
    }
  }

  async download(key: string, toFile: string) {
    const r = await this.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
    if (!r.Body) throw new Error(`Empty object ${key}`);
    await pipeline(r.Body as Readable, createWriteStream(toFile));
  }

  async upload(key: string, fromFile: string, contentType: string) {
    const { size } = await stat(fromFile);
    await this.s3.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: createReadStream(fromFile), ContentType: contentType, ContentLength: size }),
    );
  }

  async delete(key: string) {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
  }

  async deletePrefix(prefix: string) {
    if (!prefix.endsWith("/") || prefix.length < 3) throw new Error(`Refusing to delete prefix "${prefix}"`);
    let deleted = 0;
    let token: string | undefined;
    do {
      const page = await this.s3.send(new ListObjectsV2Command({ Bucket: this.bucket, Prefix: prefix, ContinuationToken: token }));
      const objects = (page.Contents ?? []).flatMap((o) => (o.Key ? [{ Key: o.Key }] : []));
      if (objects.length) {
        await this.s3.send(new DeleteObjectsCommand({ Bucket: this.bucket, Delete: { Objects: objects, Quiet: true } }));
        deleted += objects.length;
      }
      token = page.IsTruncated ? page.NextContinuationToken : undefined;
    } while (token);
    return deleted;
  }
}
