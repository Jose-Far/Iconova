import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET as getAssets } from "@/app/api/assets/route";
import { GET as getExportJob } from "@/app/api/export/jobs/[id]/route";
import { POST as postRasterExport } from "@/app/api/export/raster/route";
import { POST as postZipExport } from "@/app/api/export/zip/route";
import { GET as getHealth } from "@/app/api/health/route";
import { POST as postPresign } from "@/app/api/storage/presign/route";
import { getServerEnv } from "@/lib/env";
import {
  cleanupExpiredExportJobs,
  deleteBulkExportJob,
  getBulkExportJob,
  startBulkExportJob,
} from "@/lib/export/export-jobs";
import { getAll2DIcons, read2DSvgContent } from "@/lib/icons-2d";
import { customizeSvg } from "@/lib/studio/svg-editor";

describe("Pre-Phase 4 Gate: Studio & Export with Real Disk Assets", () => {
  it("customizes real SVG files from public/icons-2d and converts them to PNG and WebP", async () => {
    const sampleIcons = getAll2DIcons().slice(0, 3);
    expect(sampleIcons.length).toBe(3);

    for (const icon of sampleIcons) {
      const rawSvg = read2DSvgContent(icon);
      expect(rawSvg).toContain("<svg");

      const editedSvg = customizeSvg(rawSvg, {
        strokeColor: "#7C3AED",
        fillColor: "#10B981",
        width: 256,
        height: 256,
        backgroundColor: "#FFFFFF",
        paddingPercent: 10,
      });

      const pngRes = await postRasterExport(
        new NextRequest("http://localhost:3000/api/export/raster", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            svg: editedSvg,
            slug: icon.slug,
            format: "png",
            width: 256,
            height: 256,
            backgroundColor: "#FFFFFF",
            license: icon.license,
            sourceUrl: icon.sourceUrl,
          }),
        }),
      );
      expect(pngRes.status).toBe(200);
      expect(pngRes.headers.get("Content-Type")).toBe("image/png");
      expect(pngRes.headers.get("X-Asset-License")).toBe(icon.license);
      const pngBuf = Buffer.from(await pngRes.arrayBuffer());
      expect(pngBuf.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));

      const webpRes = await postRasterExport(
        new NextRequest("http://localhost:3000/api/export/raster", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            svg: editedSvg,
            slug: icon.slug,
            format: "webp",
            width: 128,
            height: 128,
            backgroundColor: "transparent",
            license: icon.license,
            sourceUrl: icon.sourceUrl,
          }),
        }),
      );
      expect(webpRes.status).toBe(200);
      expect(webpRes.headers.get("Content-Type")).toBe("image/webp");
      const webpBuf = Buffer.from(await webpRes.arrayBuffer());
      expect(webpBuf.subarray(8, 12).toString("ascii")).toBe("WEBP");
    }
  });

  it("handles bulk export job polling, failure status, and TTL cleanup", async () => {
    const slugs = getAll2DIcons()
      .slice(0, 5)
      .map((i) => i.slug);

    const createRes = await postZipExport(
      new NextRequest("http://localhost:3000/api/export/zip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slugs,
          format: "png",
          width: 64,
          height: 64,
          includeCredits: true,
        }),
      }),
    );
    expect(createRes.status).toBe(200);
    const created = (await createRes.json()) as { jobId: string; downloadUrl: string };

    const pollRes = await getExportJob(
      new NextRequest(`http://localhost:3000/api/export/jobs/${created.jobId}`),
      { params: Promise.resolve({ id: created.jobId }) },
    );
    expect(pollRes.status).toBe(200);

    const dlRes = await getExportJob(
      new NextRequest(`http://localhost:3000${created.downloadUrl}`),
      { params: Promise.resolve({ id: created.jobId }) },
    );
    const zip = await JSZip.loadAsync(Buffer.from(await dlRes.arrayBuffer()));
    expect(zip.file("CREDITS-AND-LICENSES.txt")).toBeTruthy();

    // Missing job returns 404
    const missingRes = await getExportJob(
      new NextRequest("http://localhost:3000/api/export/jobs/does-not-exist"),
      { params: Promise.resolve({ id: "does-not-exist" }) },
    );
    expect(missingRes.status).toBe(404);

    // Cleanup removes expired / deleted jobs cleanly
    const futureMs = Date.now() + 20 * 60 * 1000;
    const cleaned = cleanupExpiredExportJobs(15 * 60 * 1000, futureMs);
    expect(cleaned).toBeGreaterThanOrEqual(1);
    expect(getBulkExportJob(created.jobId)).toBeUndefined();

    const extra = await startBulkExportJob(
      { slugs: slugs.slice(0, 2), format: "json" },
      { synchronous: true },
    );
    expect(deleteBulkExportJob(extra.id)).toBe(true);
  });
});

describe("Pre-Phase 4 Gate: Security, Credential Isolation & Env Gating", () => {
  it("prevents getServerEnv from running in browser context and keeps API responses secret-free", async () => {
    const originalWindow = (globalThis as { window?: unknown }).window;
    try {
      (globalThis as { window?: unknown }).window = {};
      expect(() => getServerEnv()).toThrow(/never be called in client-side code/i);
    } finally {
      if (originalWindow === undefined) {
        delete (globalThis as { window?: unknown }).window;
      } else {
        (globalThis as { window?: unknown }).window = originalWindow;
      }
    }

    const healthRes = await getHealth();
    const healthText = await healthRes.text();
    expect(healthText).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(healthText).not.toContain("R2_SECRET_ACCESS_KEY");

    const assetsRes = await getAssets(
      new NextRequest("http://localhost:3000/api/assets?limit=2"),
    );
    const assetsText = await assetsRes.text();
    expect(assetsText).not.toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(assetsText).not.toContain("R2_SECRET_ACCESS_KEY");

    const unauthPresign = await postPresign(
      new NextRequest("http://localhost:3000/api/storage/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "assets/test.svg", format: "svg" }),
      }),
    );
    expect(unauthPresign.status).toBe(401);
  });

  it("verifies real vendor/iconify-icon-sets license quarantine and attribution if vendor exists", async () => {
    const iconifyDir = path.join(process.cwd(), "vendor", "iconify-icon-sets");
    if (!fs.existsSync(iconifyDir)) return;

    const collections = JSON.parse(
      fs.readFileSync(path.join(iconifyDir, "collections.json"), "utf8"),
    ) as Record<string, { license?: { title?: string; spdx?: string } }>;

    expect(collections.tabler?.license?.title).toBe("MIT");
    expect(collections.solar?.license?.title).toBe("CC BY 4.0");
  });
});
