import JSZip from "jszip";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET as getJobStatus } from "@/app/api/export/jobs/[id]/route";
import { POST as postRasterExport } from "@/app/api/export/raster/route";
import { POST as postZipExport } from "@/app/api/export/zip/route";
import { generateBulkExportArchive, startBulkExportJob } from "@/lib/export/export-jobs";
import { getAll2DIcons } from "@/lib/icons-2d";

describe("Server-side Bulk Export & ZIP Packaging", () => {
  const sampleSlugs = getAll2DIcons()
    .slice(0, 4)
    .map((icon) => icon.slug);

  it("generates SVG ZIP archives including CREDITS-AND-LICENSES.txt and metadata.json", async () => {
    const result = await generateBulkExportArchive({
      slugs: sampleSlugs,
      format: "svg",
      width: 256,
      height: 256,
      includeCredits: true,
    });

    expect(result.mimeType).toBe("application/zip");
    const zip = await JSZip.loadAsync(result.buffer);
    const fileNames = Object.keys(zip.files);

    expect(fileNames).toContain("CREDITS-AND-LICENSES.txt");
    expect(fileNames).toContain("metadata.json");
    for (const slug of sampleSlugs) {
      expect(fileNames).toContain(`icons/${slug}.svg`);
    }

    const creditsText = await zip.file("CREDITS-AND-LICENSES.txt")!.async("string");
    expect(creditsText).toContain("SOURCE COLLECTIONS & LICENSE REQUIREMENTS");
  });

  it("generates PNG ZIP archives and JSON metadata exports", async () => {
    const pngZip = await generateBulkExportArchive({
      slugs: sampleSlugs.slice(0, 2),
      format: "png",
      width: 128,
      height: 128,
    });
    const zip = await JSZip.loadAsync(pngZip.buffer);
    const pngBytes = await zip.file(`icons/${sampleSlugs[0]}.png`)!.async("nodebuffer");
    expect(pngBytes.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));

    const jsonExport = await generateBulkExportArchive({
      slugs: sampleSlugs,
      format: "json",
    });
    const parsed = JSON.parse(jsonExport.buffer.toString("utf8")) as {
      count: number;
      icons: Array<{ slug: string; license: string }>;
    };
    expect(parsed.count).toBe(sampleSlugs.length);
    expect(parsed.icons[0]?.license).toBeTruthy();
  });

  it("tracks large export jobs asynchronously and serves ready downloads via /api/export/jobs/[id]", async () => {
    const largeSlugs = getAll2DIcons()
      .slice(0, 25)
      .map((icon) => icon.slug);

    const job = await startBulkExportJob(
      {
        slugs: largeSlugs,
        format: "svg",
        includeCredits: true,
      },
      { synchronous: true },
    );

    expect(job.status).toBe("ready");
    expect(job.processed).toBe(25);

    const statusRes = await getJobStatus(
      new NextRequest(`http://localhost:3000/api/export/jobs/${job.id}`),
      { params: Promise.resolve({ id: job.id }) },
    );
    expect(statusRes.status).toBe(200);
    const statusJson = (await statusRes.json()) as {
      status: string;
      downloadUrl: string;
    };
    expect(statusJson.status).toBe("ready");
    expect(statusJson.downloadUrl).toContain("?download=1");

    const downloadRes = await getJobStatus(
      new NextRequest(`http://localhost:3000/api/export/jobs/${job.id}?download=1`),
      { params: Promise.resolve({ id: job.id }) },
    );
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers.get("Content-Type")).toBe("application/zip");
  });

  it("enforces license policies on /api/export/raster and /api/export/zip", async () => {
    const forbiddenRaster = await postRasterExport(
      new NextRequest("http://localhost:3000/api/export/raster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M0 0h24"/></svg>',
          slug: "blocked-icon",
          format: "png",
          width: 128,
          height: 128,
          license: "GPL-3.0",
        }),
      }),
    );
    expect(forbiddenRaster.status).toBe(403);

    const badZip = await postZipExport(
      new NextRequest("http://localhost:3000/api/export/zip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slugs: ["nonexistent-slug-xyz"],
          format: "svg",
        }),
      }),
    );
    expect(badZip.status).toBe(400);
  });
});
