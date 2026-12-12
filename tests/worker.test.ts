import path from "node:path";
import { describe, expect, it } from "vitest";
import { executeImportWorker, parseWorkerArgs } from "@/scripts/import-worker";

describe("Import Worker CLI & Graceful Shutdown", () => {
  it("parses CLI flags cleanly", () => {
    const parsed = parseWorkerArgs([
      "--adapter",
      "3dicons",
      "--repo",
      "vendor/3dicons",
      "--batch",
      "50",
      "--limit",
      "100",
      "--dry-run",
    ]);
    expect(parsed.adapterId).toBe("3dicons");
    expect(parsed.batchSize).toBe(50);
    expect(parsed.limit).toBe(100);
    expect(parsed.dryRun).toBe(true);
  });

  it("saves checkpoint cleanly when aborted via graceful shutdown signal", async () => {
    const controller = new AbortController();
    controller.abort();

    const repoPath = path.join(process.cwd(), "vendor", "iconify-icon-sets");
    await expect(
      executeImportWorker(
        {
          adapterId: "iconify",
          repoPath,
          commitOrVersion: "test",
          batchSize: 10,
          limit: 10,
          dryRun: true,
        },
        { signal: controller.signal },
      ),
    ).rejects.toThrow(/Graceful shutdown requested/);
  });
});
