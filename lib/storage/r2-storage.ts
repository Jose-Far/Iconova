import crypto from "node:crypto";
import {
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getServerEnv } from "@/lib/env";
import type { AssetFormat } from "@/lib/types/assets";

export type SupportedR2Format = Exclude<AssetFormat, "blend">;

export interface FormatPolicy {
  mimeTypes: string[];
  extension: string;
  maxBytes: number;
}

export const FORMAT_POLICIES: Record<SupportedR2Format, FormatPolicy> = {
  svg: {
    mimeTypes: ["image/svg+xml"],
    extension: "svg",
    maxBytes: 2 * 1024 * 1024,
  },
  png: {
    mimeTypes: ["image/png"],
    extension: "png",
    maxBytes: 25 * 1024 * 1024,
  },
  webp: {
    mimeTypes: ["image/webp"],
    extension: "webp",
    maxBytes: 15 * 1024 * 1024,
  },
  jpg: {
    mimeTypes: ["image/jpeg"],
    extension: "jpg",
    maxBytes: 15 * 1024 * 1024,
  },
  gif: {
    mimeTypes: ["image/gif"],
    extension: "gif",
    maxBytes: 25 * 1024 * 1024,
  },
  lottie: {
    mimeTypes: ["application/json"],
    extension: "json",
    maxBytes: 10 * 1024 * 1024,
  },
  glb: {
    mimeTypes: ["model/gltf-binary", "application/octet-stream"],
    extension: "glb",
    maxBytes: 100 * 1024 * 1024,
  },
  gltf: {
    mimeTypes: ["model/gltf+json", "application/json"],
    extension: "gltf",
    maxBytes: 50 * 1024 * 1024,
  },
  obj: {
    mimeTypes: ["model/obj", "text/plain", "application/octet-stream"],
    extension: "obj",
    maxBytes: 100 * 1024 * 1024,
  },
  fbx: {
    mimeTypes: ["application/octet-stream"],
    extension: "fbx",
    maxBytes: 150 * 1024 * 1024,
  },
  stl: {
    mimeTypes: ["model/stl", "application/sla", "application/octet-stream"],
    extension: "stl",
    maxBytes: 100 * 1024 * 1024,
  },
  usdz: {
    mimeTypes: ["model/vnd.usdz+zip", "application/octet-stream"],
    extension: "usdz",
    maxBytes: 150 * 1024 * 1024,
  },
};

export interface R2ObjectMetadata {
  sha256: string;
  format: SupportedR2Format;
  contentType: string;
  sizeBytes: number;
  originalUrl?: string;
  sourceRepo?: string;
  license?: string;
  slug?: string;
}

export interface R2UploadInput {
  key: string;
  body: Buffer;
  format: SupportedR2Format;
  contentType?: string;
  cacheControl?: string;
  metadata?: Partial<
    Omit<R2ObjectMetadata, "sha256" | "format" | "contentType" | "sizeBytes">
  >;
}

export interface R2UploadResult {
  key: string;
  cdnUrl: string;
  sha256: string;
  sizeBytes: number;
  contentType: string;
  cacheControl: string;
  skippedDuplicate: boolean;
  metadata: Record<string, string>;
}

export interface R2DownloadResult {
  key: string;
  body: Buffer;
  contentType: string;
  cacheControl?: string;
  metadata: Record<string, string>;
}

export interface DirectUploadUrlInput {
  key: string;
  format: SupportedR2Format;
  contentType?: string;
  expiresInSeconds?: number;
  cacheControl?: string;
}

export interface DirectUploadUrlResult {
  uploadUrl: string;
  key: string;
  cdnUrl: string;
  contentType: string;
  expiresInSeconds: number;
}

export interface R2Transport {
  headObject(
    bucket: string,
    key: string,
  ): Promise<{
    exists: boolean;
    metadata: Record<string, string>;
    contentType?: string;
    sizeBytes?: number;
  }>;
  putObject(params: {
    bucket: string;
    key: string;
    body: Buffer;
    contentType: string;
    cacheControl: string;
    metadata: Record<string, string>;
  }): Promise<void>;
  getObject(bucket: string, key: string): Promise<R2DownloadResult | null>;
  createPresignedPutUrl(params: {
    bucket: string;
    key: string;
    contentType: string;
    cacheControl: string;
    expiresInSeconds: number;
  }): Promise<string>;
}

export class R2ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "R2ValidationError";
  }
}

export function computeSha256(data: Buffer | string): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

export function isSupportedR2Format(value: string): value is SupportedR2Format {
  return value in FORMAT_POLICIES;
}

export function validateAssetPayload(
  format: string,
  body: Buffer,
  contentType?: string,
): { format: SupportedR2Format; contentType: string } {
  if (!isSupportedR2Format(format)) {
    throw new R2ValidationError(`Unsupported asset format: "${format}"`);
  }
  const policy = FORMAT_POLICIES[format];
  if (body.length === 0) {
    throw new R2ValidationError(`Asset payload for format "${format}" is empty`);
  }
  if (body.length > policy.maxBytes) {
    throw new R2ValidationError(
      `Asset exceeds max allowed size for "${format}" (${body.length} > ${policy.maxBytes} bytes)`,
    );
  }

  const resolvedContentType = contentType ?? policy.mimeTypes[0];
  if (!policy.mimeTypes.includes(resolvedContentType)) {
    throw new R2ValidationError(
      `Invalid content-type "${resolvedContentType}" for format "${format}". Allowed: ${policy.mimeTypes.join(", ")}`,
    );
  }

  if (format === "svg") {
    const snippet = body.subarray(0, 512).toString("utf8").trimStart();
    if (!snippet.includes("<svg") && !snippet.startsWith("<?xml")) {
      throw new R2ValidationError("Invalid SVG payload: missing <svg> root element");
    }
  } else if (format === "png") {
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47]);
    if (!body.subarray(0, 4).equals(pngMagic)) {
      throw new R2ValidationError("Invalid PNG payload: signature mismatch");
    }
  } else if (format === "glb") {
    if (body.subarray(0, 4).toString("ascii") !== "glTF") {
      throw new R2ValidationError("Invalid GLB payload: missing glTF binary header");
    }
  } else if (format === "lottie" || format === "gltf") {
    try {
      JSON.parse(body.toString("utf8"));
    } catch {
      throw new R2ValidationError(`Invalid ${format.toUpperCase()} JSON payload`);
    }
  }

  return { format, contentType: resolvedContentType };
}

class AwsS3R2Transport implements R2Transport {
  private readonly client: S3Client;

  constructor(accountId: string, accessKeyId: string, secretAccessKey: string) {
    this.client = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }

  async headObject(bucket: string, key: string) {
    try {
      const res = await this.client.send(
        new HeadObjectCommand({ Bucket: bucket, Key: key }),
      );
      return {
        exists: true,
        metadata: res.Metadata ?? {},
        contentType: res.ContentType,
        sizeBytes: res.ContentLength,
      };
    } catch (err: unknown) {
      const status = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata
        ?.httpStatusCode;
      if (status === 404) {
        return { exists: false, metadata: {} };
      }
      throw err;
    }
  }

  async putObject(params: {
    bucket: string;
    key: string;
    body: Buffer;
    contentType: string;
    cacheControl: string;
    metadata: Record<string, string>;
  }) {
    await this.client.send(
      new PutObjectCommand({
        Bucket: params.bucket,
        Key: params.key,
        Body: params.body,
        ContentType: params.contentType,
        CacheControl: params.cacheControl,
        Metadata: params.metadata,
      }),
    );
  }

  async getObject(bucket: string, key: string): Promise<R2DownloadResult | null> {
    try {
      const res = await this.client.send(
        new GetObjectCommand({ Bucket: bucket, Key: key }),
      );
      const bytes = res.Body ? await res.Body.transformToByteArray() : new Uint8Array();
      return {
        key,
        body: Buffer.from(bytes),
        contentType: res.ContentType ?? "application/octet-stream",
        cacheControl: res.CacheControl,
        metadata: res.Metadata ?? {},
      };
    } catch (err: unknown) {
      const status = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata
        ?.httpStatusCode;
      if (status === 404) return null;
      throw err;
    }
  }

  async createPresignedPutUrl(params: {
    bucket: string;
    key: string;
    contentType: string;
    cacheControl: string;
    expiresInSeconds: number;
  }): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: params.bucket,
      Key: params.key,
      ContentType: params.contentType,
      CacheControl: params.cacheControl,
    });
    return getSignedUrl(this.client, command, {
      expiresIn: params.expiresInSeconds,
    });
  }
}

export class InMemoryR2Transport implements R2Transport {
  public readonly objects = new Map<
    string,
    {
      body: Buffer;
      contentType: string;
      cacheControl: string;
      metadata: Record<string, string>;
    }
  >();

  async headObject(bucket: string, key: string) {
    const item = this.objects.get(`${bucket}/${key}`);
    if (!item) return { exists: false, metadata: {} };
    return {
      exists: true,
      metadata: item.metadata,
      contentType: item.contentType,
      sizeBytes: item.body.length,
    };
  }

  async putObject(params: {
    bucket: string;
    key: string;
    body: Buffer;
    contentType: string;
    cacheControl: string;
    metadata: Record<string, string>;
  }) {
    this.objects.set(`${params.bucket}/${params.key}`, {
      body: Buffer.from(params.body),
      contentType: params.contentType,
      cacheControl: params.cacheControl,
      metadata: { ...params.metadata },
    });
  }

  async getObject(bucket: string, key: string): Promise<R2DownloadResult | null> {
    const item = this.objects.get(`${bucket}/${key}`);
    if (!item) return null;
    return {
      key,
      body: Buffer.from(item.body),
      contentType: item.contentType,
      cacheControl: item.cacheControl,
      metadata: { ...item.metadata },
    };
  }

  async createPresignedPutUrl(params: {
    bucket: string;
    key: string;
    contentType: string;
    cacheControl: string;
    expiresInSeconds: number;
  }): Promise<string> {
    return `https://mock-r2.local/${params.bucket}/${params.key}?contentType=${encodeURIComponent(params.contentType)}&expires=${params.expiresInSeconds}`;
  }
}

export interface R2StorageOptions {
  bucketName?: string;
  publicBaseUrl?: string;
  defaultCacheControl?: string;
  maxRetries?: number;
  retryDelayMs?: number;
  transport?: R2Transport;
}

export class R2StorageAdapter {
  private readonly bucketName: string;
  private readonly publicBaseUrl: string;
  private readonly defaultCacheControl: string;
  private readonly maxRetries: number;
  private readonly retryDelayMs: number;
  private readonly transport: R2Transport;
  private readonly checksumIndex = new Map<string, string>();

  constructor(options: R2StorageOptions = {}) {
    const env = getServerEnv();
    this.bucketName = options.bucketName ?? env.R2_BUCKET_NAME;
    this.publicBaseUrl = (
      options.publicBaseUrl ??
      env.R2_PUBLIC_BASE_URL ??
      env.NEXT_PUBLIC_CDN_URL ??
      ""
    ).replace(/\/+$/, "");
    this.defaultCacheControl =
      options.defaultCacheControl ?? "public, max-age=31536000, immutable";
    this.maxRetries = options.maxRetries ?? 3;
    this.retryDelayMs = options.retryDelayMs ?? 100;

    if (options.transport) {
      this.transport = options.transport;
    } else if (env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY) {
      this.transport = new AwsS3R2Transport(
        env.R2_ACCOUNT_ID,
        env.R2_ACCESS_KEY_ID,
        env.R2_SECRET_ACCESS_KEY,
      );
    } else {
      throw new Error(
        "Cloudflare R2 is not configured. Provide R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY or inject a mock transport.",
      );
    }
  }

  private async withRetry<T>(operation: () => Promise<T>): Promise<T> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        return await operation();
      } catch (err) {
        if (err instanceof R2ValidationError) throw err;
        lastError = err;
        if (attempt < this.maxRetries && this.retryDelayMs > 0) {
          await new Promise((resolve) =>
            setTimeout(resolve, this.retryDelayMs * attempt),
          );
        }
      }
    }
    throw lastError;
  }

  getCdnUrl(key: string): string {
    const cleanKey = key.replace(/^\/+/, "");
    if (!this.publicBaseUrl) return `/${cleanKey}`;
    return `${this.publicBaseUrl}/${cleanKey}`;
  }

  buildAssetKey(collection: string, slug: string, format: SupportedR2Format): string {
    const ext = FORMAT_POLICIES[format].extension;
    return `assets/${collection}/${slug}.${ext}`;
  }

  buildThumbnailKey(
    collection: string,
    slug: string,
    format: "webp" | "png" = "webp",
  ): string {
    return `thumbnails/${collection}/${slug}.${format}`;
  }

  hasChecksum(sha256: string): string | undefined {
    return this.checksumIndex.get(sha256);
  }

  async uploadAsset(input: R2UploadInput): Promise<R2UploadResult> {
    const { format, contentType } = validateAssetPayload(
      input.format,
      input.body,
      input.contentType,
    );
    const sha256 = computeSha256(input.body);
    const cacheControl = input.cacheControl ?? this.defaultCacheControl;

    // 1. In-process duplicate check by SHA-256
    const knownKey = this.checksumIndex.get(sha256);
    if (knownKey) {
      return {
        key: knownKey,
        cdnUrl: this.getCdnUrl(knownKey),
        sha256,
        sizeBytes: input.body.length,
        contentType,
        cacheControl,
        skippedDuplicate: true,
        metadata: { sha256, format },
      };
    }

    // 2. Remote HEAD check for idempotent re-runs
    const head = await this.withRetry(() =>
      this.transport.headObject(this.bucketName, input.key),
    );
    if (head.exists && head.metadata.sha256 === sha256) {
      this.checksumIndex.set(sha256, input.key);
      return {
        key: input.key,
        cdnUrl: this.getCdnUrl(input.key),
        sha256,
        sizeBytes: input.body.length,
        contentType,
        cacheControl,
        skippedDuplicate: true,
        metadata: head.metadata,
      };
    }

    const metadata: Record<string, string> = {
      sha256,
      format,
      ...(input.metadata?.slug ? { slug: input.metadata.slug } : {}),
      ...(input.metadata?.license ? { license: input.metadata.license } : {}),
      ...(input.metadata?.sourceRepo ? { "source-repo": input.metadata.sourceRepo } : {}),
      ...(input.metadata?.originalUrl
        ? { "original-url": input.metadata.originalUrl }
        : {}),
    };

    await this.withRetry(() =>
      this.transport.putObject({
        bucket: this.bucketName,
        key: input.key,
        body: input.body,
        contentType,
        cacheControl,
        metadata,
      }),
    );

    this.checksumIndex.set(sha256, input.key);

    return {
      key: input.key,
      cdnUrl: this.getCdnUrl(input.key),
      sha256,
      sizeBytes: input.body.length,
      contentType,
      cacheControl,
      skippedDuplicate: false,
      metadata,
    };
  }

  async uploadThumbnail(
    collection: string,
    slug: string,
    body: Buffer,
    format: "webp" | "png" = "webp",
  ): Promise<R2UploadResult> {
    const key = this.buildThumbnailKey(collection, slug, format);
    return this.uploadAsset({
      key,
      body,
      format,
      metadata: { slug },
    });
  }

  async downloadAsset(key: string): Promise<R2DownloadResult | null> {
    return this.withRetry(() => this.transport.getObject(this.bucketName, key));
  }

  async createDirectUploadUrl(
    input: DirectUploadUrlInput,
  ): Promise<DirectUploadUrlResult> {
    if (!isSupportedR2Format(input.format)) {
      throw new R2ValidationError(`Unsupported asset format: "${input.format}"`);
    }
    const policy = FORMAT_POLICIES[input.format];
    const contentType = input.contentType ?? policy.mimeTypes[0];
    if (!policy.mimeTypes.includes(contentType)) {
      throw new R2ValidationError(
        `Invalid content-type "${contentType}" for format "${input.format}"`,
      );
    }

    const expiresInSeconds = Math.min(3600, Math.max(60, input.expiresInSeconds ?? 300));
    const cacheControl = input.cacheControl ?? this.defaultCacheControl;

    const uploadUrl = await this.withRetry(() =>
      this.transport.createPresignedPutUrl({
        bucket: this.bucketName,
        key: input.key,
        contentType,
        cacheControl,
        expiresInSeconds,
      }),
    );

    return {
      uploadUrl,
      key: input.key,
      cdnUrl: this.getCdnUrl(input.key),
      contentType,
      expiresInSeconds,
    };
  }
}
