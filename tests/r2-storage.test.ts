import { describe, expect, it } from "vitest";
import {
  InMemoryR2Transport,
  R2StorageAdapter,
  R2ValidationError,
  type R2Transport,
} from "@/lib/storage/r2-storage";

const VALID_SVG = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>',
  "utf8",
);
const VALID_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
const VALID_GLB = Buffer.from("glTF\x02\x00\x00\x00\x0c\x00\x00\x00", "ascii");

describe("R2StorageAdapter", () => {
  it("uploads, retrieves, and generates CDN URLs for 2D and 3D assets", async () => {
    const transport = new InMemoryR2Transport();
    const r2 = new R2StorageAdapter({
      bucketName: "test-bucket",
      publicBaseUrl: "https://cdn.example.com",
      transport,
    });

    const svgRes = await r2.uploadAsset({
      key: r2.buildAssetKey("lucide-icons", "arrow-right", "svg"),
      body: VALID_SVG,
      format: "svg",
      metadata: {
        slug: "arrow-right",
        license: "ISC",
        sourceRepo: "https://github.com/lucide-icons/lucide",
        originalUrl:
          "https://github.com/lucide-icons/lucide/blob/main/icons/arrow-right.svg",
      },
    });

    expect(svgRes.skippedDuplicate).toBe(false);
    expect(svgRes.cdnUrl).toBe(
      "https://cdn.example.com/assets/lucide-icons/arrow-right.svg",
    );
    expect(svgRes.cacheControl).toContain("immutable");
    expect(svgRes.metadata["source-repo"]).toBe("https://github.com/lucide-icons/lucide");

    const downloaded = await r2.downloadAsset(svgRes.key);
    expect(downloaded).not.toBeNull();
    expect(downloaded?.body.toString("utf8")).toBe(VALID_SVG.toString("utf8"));

    const glbRes = await r2.uploadAsset({
      key: r2.buildAssetKey("claydrop-3d", "rocket", "glb"),
      body: VALID_GLB,
      format: "glb",
      metadata: { slug: "rocket", license: "CC-BY-4.0" },
    });
    expect(glbRes.contentType).toBe("model/gltf-binary");
    expect(glbRes.cdnUrl).toBe("https://cdn.example.com/assets/claydrop-3d/rocket.glb");
  });

  it("detects duplicate uploads by SHA-256 checksum and skips re-uploading", async () => {
    const transport = new InMemoryR2Transport();
    const r2 = new R2StorageAdapter({
      bucketName: "test-bucket",
      publicBaseUrl: "https://cdn.example.com",
      transport,
    });

    const first = await r2.uploadAsset({
      key: "assets/set-a/home.png",
      body: VALID_PNG,
      format: "png",
    });
    const second = await r2.uploadAsset({
      key: "assets/set-b/home-copy.png",
      body: Buffer.from(VALID_PNG),
      format: "png",
    });

    expect(first.skippedDuplicate).toBe(false);
    expect(second.skippedDuplicate).toBe(true);
    expect(second.sha256).toBe(first.sha256);
    expect(transport.objects.size).toBe(1);
  });

  it("rejects invalid formats, content-types, empty files, and malformed payloads", async () => {
    const r2 = new R2StorageAdapter({
      bucketName: "test-bucket",
      transport: new InMemoryR2Transport(),
    });

    await expect(
      r2.uploadAsset({
        key: "assets/bad/empty.svg",
        body: Buffer.alloc(0),
        format: "svg",
      }),
    ).rejects.toThrow(R2ValidationError);

    await expect(
      r2.uploadAsset({
        key: "assets/bad/fake.png",
        body: Buffer.from("not-a-png"),
        format: "png",
      }),
    ).rejects.toThrow(R2ValidationError);

    await expect(
      r2.uploadAsset({
        key: "assets/bad/wrong-mime.svg",
        body: VALID_SVG,
        format: "svg",
        contentType: "image/png",
      }),
    ).rejects.toThrow(R2ValidationError);

    await expect(
      r2.uploadAsset({
        key: "assets/bad/fake.glb",
        body: Buffer.from("INVALID"),
        format: "glb",
      }),
    ).rejects.toThrow(R2ValidationError);
  });

  it("retries transient S3 transport failures and succeeds", async () => {
    const base = new InMemoryR2Transport();
    let putAttempts = 0;

    const flakyTransport: R2Transport = {
      headObject: (b, k) => base.headObject(b, k),
      getObject: (b, k) => base.getObject(b, k),
      createPresignedPutUrl: (p) => base.createPresignedPutUrl(p),
      putObject: async (params) => {
        putAttempts++;
        if (putAttempts < 3) {
          throw new Error("Transient R2 503 error");
        }
        return base.putObject(params);
      },
    };

    const r2 = new R2StorageAdapter({
      bucketName: "test-bucket",
      maxRetries: 3,
      retryDelayMs: 1,
      transport: flakyTransport,
    });

    const result = await r2.uploadAsset({
      key: "assets/test/retry.svg",
      body: VALID_SVG,
      format: "svg",
    });

    expect(putAttempts).toBe(3);
    expect(result.skippedDuplicate).toBe(false);
  });

  it("generates direct-to-storage presigned upload URLs without routing binaries through Next.js", async () => {
    const r2 = new R2StorageAdapter({
      bucketName: "test-bucket",
      publicBaseUrl: "https://cdn.example.com",
      transport: new InMemoryR2Transport(),
    });

    const signed = await r2.createDirectUploadUrl({
      key: "assets/clay/model.glb",
      format: "glb",
      expiresInSeconds: 600,
    });

    expect(signed.uploadUrl).toContain("assets/clay/model.glb");
    expect(signed.cdnUrl).toBe("https://cdn.example.com/assets/clay/model.glb");
    expect(signed.expiresInSeconds).toBe(600);
  });
});
