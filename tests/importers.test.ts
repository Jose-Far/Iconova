import { describe, expect, it } from "vitest";
import { getImporterAdapter, IMPORTER_ADAPTERS } from "@/lib/importers/adapters";
import { InMemoryAdapterFileSystem } from "@/lib/importers/fs-adapter";
import { ImportJobRunner, InMemoryImportMetadataSink } from "@/lib/importers/job-runner";
import { evaluateLicensePolicy } from "@/lib/importers/license-policy";
import { InMemoryR2Transport, R2StorageAdapter } from "@/lib/storage/r2-storage";

const SVG_HOME =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
const SVG_USER =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/></svg>';
const SVG_STAR =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><polygon points="12 2 15 8 22 9"/></svg>';
const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01]);
const GLB_BYTES = Buffer.from("glTF\x02\x00\x00\x00\x0c\x00\x00\x00", "ascii");

describe("License policy & quarantine validation", () => {
  it("allows permissive licenses and enforces attribution flags correctly", () => {
    const mit = evaluateLicensePolicy({
      licenseIdentifier: "MIT",
      collectionName: "Tabler",
      repoUrl: "https://github.com/tabler/tabler-icons",
    });
    expect(mit.allowed).toBe(true);
    expect(mit.attributionRequired).toBe(false);

    const ccBy = evaluateLicensePolicy({
      licenseIdentifier: "CC BY 4.0",
      collectionName: "Solar",
      repoUrl: "https://github.com/480-Design/Solar-Icon-Set",
    });
    expect(ccBy.allowed).toBe(true);
    expect(ccBy.spdxId).toBe("CC-BY-4.0");
    expect(ccBy.attributionRequired).toBe(true);
  });

  it("rejects unknown, copyleft, non-commercial, and non-redistributable licenses", () => {
    for (const lic of [
      "Unknown",
      "",
      "GPL-3.0",
      "CC BY-NC 4.0",
      "CC BY-SA 4.0",
      "OFL-1.1",
    ]) {
      const res = evaluateLicensePolicy({
        licenseIdentifier: lic,
        collectionName: "Test",
        repoUrl: "https://github.com/test/repo",
      });
      expect(res.allowed).toBe(false);
    }

    const noRedist = evaluateLicensePolicy({
      licenseIdentifier: "MIT",
      redistributionAllowed: false,
      collectionName: "Blocked",
      repoUrl: "https://github.com/test/blocked",
    });
    expect(noRedist.allowed).toBe(false);
  });
});

describe("Modular 7 GitHub adapters", () => {
  it("registers all 7 repository adapters", () => {
    expect(IMPORTER_ADAPTERS.map((a) => a.id)).toEqual([
      "iconify",
      "icon-db",
      "ui-icons-hub",
      "3dicons",
      "iconsouk-soft-3d",
      "jolloficons",
      "3d-emoji-assets-generator",
    ]);
  });

  it("reads normalized assets from iconify, 3dicons, ui-icons-hub, icon-db, iconsouk, jolloficons, and 3d-emoji", async () => {
    const fs = new InMemoryAdapterFileSystem({
      "iconify/collections.json": JSON.stringify({
        tabler: { name: "Tabler", license: { spdx: "MIT" } },
        gplset: { name: "GPL Set", license: { spdx: "GPL-3.0" } },
      }),
      "iconify/json/tabler.json": JSON.stringify({
        prefix: "tabler",
        icons: { home: { body: "<path d='M0 0'/>" } },
      }),
      "iconify/json/gplset.json": JSON.stringify({
        prefix: "gplset",
        icons: { bad: { body: "<path d='M0 0'/>" } },
      }),
      "3dicons/LICENSE": "Creative Commons Zero v1.0 Universal (CC0)",
      "3dicons/png/rocket.png": PNG_BYTES,
      "3dicons/glb/rocket.glb": GLB_BYTES,
      "ui-icons-hub/index.json": JSON.stringify([
        { name: "Bell", set: "Lucide", license: "ISC", svg: SVG_HOME },
      ]),
      "icon-db/LICENSE": "MIT License",
      "icon-db/svgs/check.svg": SVG_USER,
      "iconsouk/LICENSE": "MIT License",
      "iconsouk/assets/wallet.png": PNG_BYTES,
      "jolloficons/LICENSE": "MIT License",
      "jolloficons/svg/palm.svg": SVG_STAR,
      "emoji3d/LICENSE": "Apache License 2.0",
      "emoji3d/out/smile.png": PNG_BYTES,
    });

    const iconifyItems = await getImporterAdapter("iconify")!.readAssets({
      repoRoot: "iconify",
      commitOrVersion: "abc123",
      fs,
    });
    expect(iconifyItems).toHaveLength(2);

    const threeDItems = await getImporterAdapter("3dicons")!.readAssets({
      repoRoot: "3dicons",
      commitOrVersion: "v1.0",
      fs,
    });
    expect(threeDItems).toHaveLength(2);
    expect(threeDItems.map((i) => i.format)).toEqual(["glb", "png"]);

    const uiHubItems = await getImporterAdapter("ui-icons-hub")!.readAssets({
      repoRoot: "ui-icons-hub",
      commitOrVersion: "main",
      fs,
    });
    expect(uiHubItems).toHaveLength(1);

    const iconDbItems = await getImporterAdapter("icon-db")!.readAssets({
      repoRoot: "icon-db",
      commitOrVersion: "main",
      fs,
    });
    expect(iconDbItems[0]?.licenseIdentifier).toBe("MIT");

    const iconsoukItems = await getImporterAdapter("iconsouk-soft-3d")!.readAssets({
      repoRoot: "iconsouk",
      commitOrVersion: "main",
      fs,
    });
    expect(iconsoukItems[0]?.dimension).toBe("3d");

    const jollofItems = await getImporterAdapter("jolloficons")!.readAssets({
      repoRoot: "jolloficons",
      commitOrVersion: "main",
      fs,
    });
    expect(jollofItems[0]?.rawName).toBe("palm");

    const emojiItems = await getImporterAdapter("3d-emoji-assets-generator")!.readAssets({
      repoRoot: "emoji3d",
      commitOrVersion: "main",
      fs,
    });
    expect(emojiItems[0]?.licenseIdentifier).toBe("Apache-2.0");
  });
});

describe("ImportJobRunner (quarantine, duplicate skipping, and crash recovery)", () => {
  it("quarantines unknown/incompatible licenses, skips duplicate checksums, and resumes interrupted jobs", async () => {
    const fs = new InMemoryAdapterFileSystem({
      "iconify/collections.json": JSON.stringify({
        tabler: { name: "Tabler", license: { spdx: "MIT" } },
        gplset: { name: "GPL Set", license: { spdx: "GPL-3.0" } },
      }),
      "iconify/json/tabler.json": JSON.stringify({
        prefix: "tabler",
        icons: {
          home: { body: "<path d='M1 1'/>" },
          "home-dup": { body: "<path d='M1 1'/>" },
          user: { body: "<path d='M2 2'/>" },
          star: { body: "<path d='M3 3'/>" },
        },
      }),
      "iconify/json/gplset.json": JSON.stringify({
        prefix: "gplset",
        icons: {
          forbidden: { body: "<path d='M9 9'/>" },
        },
      }),
    });

    const adapter = getImporterAdapter("iconify")!;
    const transport = new InMemoryR2Transport();
    const storage = new R2StorageAdapter({
      bucketName: "test-bucket",
      publicBaseUrl: "https://cdn.example.com",
      transport,
    });
    const sink = new InMemoryImportMetadataSink();
    const runner = new ImportJobRunner();

    // First run crashes deliberately at item index 3 (4th icon) with batchSize=2
    let jobId = "";
    const originalCreate = sink.createJob.bind(sink);
    sink.createJob = async (input) => {
      const created = await originalCreate(input);
      jobId = created.id;
      return created;
    };

    await expect(
      runner.run({
        adapter,
        context: { repoRoot: "iconify", commitOrVersion: "v2", fs },
        storage,
        sink,
        batchSize: 2,
        onBeforeItem: (index) => {
          if (index === 3) {
            throw new Error("Simulated worker crash");
          }
        },
      }),
    ).rejects.toThrow("Simulated worker crash");

    const failedJob = await sink.getJob(jobId);
    expect(failedJob?.status).toBe("failed");
    expect(failedJob?.cursorState.nextIndex).toBe(3);

    // Resume from checkpoint — already completed items 0..2 must NOT be re-uploaded
    const completed = await runner.run({
      adapter,
      context: { repoRoot: "iconify", commitOrVersion: "v2", fs },
      storage,
      sink,
      batchSize: 2,
      resumeJobId: jobId,
    });

    expect(completed.status).toBe("completed");
    expect(completed.processedItems).toBe(5);
    expect(completed.quarantinedItems).toBe(1);
    expect(sink.quarantined).toHaveLength(1);
    expect(sink.quarantined[0]?.licenseIdentifier).toBe("GPL-3.0");
    // home + home-dup share identical SVG bytes -> home-dup skipped; user + star uploaded -> 3 unique uploads total
    expect(completed.uploadedItems).toBe(3);
    expect(completed.skippedDuplicates).toBe(1);
    expect(transport.objects.size).toBe(3);
  });
});
