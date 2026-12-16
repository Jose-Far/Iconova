import { describe, expect, it } from "vitest";
import {
  checkPackRedistribution,
  getIconAttributionSnippets,
} from "@/lib/attribution";
import {
  allocateUniqueSlug,
  buildTags,
  extractDominantPaletteFromRgba,
  normalizeCategorySlug,
  toSlug,
  toTitleName,
} from "@/lib/slug";

describe("Ingestion helpers: slugs, dedupe, and dominant palette", () => {
  it("normalizes slugs and titles consistently", () => {
    expect(toSlug("  Bear & Heart_3D! ")).toBe("bear-and-heart-3d");
    expect(toTitleName("3d-coin-clay")).toBe("3d Coin Clay");
  });

  it("deduplicates colliding slugs by prefixing set slug", () => {
    const used = new Set<string>();
    expect(allocateUniqueSlug("rocket", "original", used)).toBe("rocket");
    expect(allocateUniqueSlug("rocket", "3dicons", used)).toBe("3dicons-rocket");
    expect(allocateUniqueSlug("rocket", "iconsouk", used)).toBe("iconsouk-rocket");
    expect(allocateUniqueSlug("rocket", "iconsouk", used)).toBe("iconsouk-rocket-2");
  });

  it("extracts dominant color and swatch palette ignoring transparent pixels", () => {
    // 4 pixels: 2 transparent, 2 vivid blue (#2563EB -> RGB 37, 99, 235)
    const rgba = Uint8Array.from([
      0, 0, 0, 0,
      255, 255, 255, 10,
      37, 99, 235, 255,
      37, 99, 235, 255,
    ]);
    const res = extractDominantPaletteFromRgba(rgba);
    expect(res.dominantColor).toBe("#2563EB");
    expect(res.palette).toContain("#2563EB");
  });

  it("normalizes categories and builds concise deduplicated tags", () => {
    expect(normalizeCategorySlug("money-coin", "bitcoin")).toBe("finance");
    expect(normalizeCategorySlug("comm", "chat")).toBe("communication");
    expect(buildTags("3d-coin-clay", ["3dicons", "clay", "finance"])).toEqual([
      "3d",
      "coin",
      "clay",
      "3dicons",
      "finance",
    ]);
  });
});

describe("Per-set attribution & ZIP repack license gating", () => {
  it("generates required Novissium CC BY 4.0 attribution HTML, Markdown, and Text", () => {
    const snippets = getIconAttributionSnippets(
      {
        name: "Bear Heart",
        set: "iconsouk-soft-3d",
        author: "Novissium",
        license: "CC BY 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
        sourceUrl: "https://github.com/Novissium/iconsouk-soft-3d",
        attributionRequired: true,
        attributionText:
          "Icons: Soft 3D from iconsouk.com – by Novissium (novissium.com) | Licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/)",
        modifiedNote: "Converted from SVG",
      },
      "/icons/bear-heart",
    );

    expect(snippets.attributionRequired).toBe(true);
    expect(snippets.text).toContain(
      "Icons: Soft 3D from iconsouk.com – by Novissium (novissium.com)",
    );
    expect(snippets.text).toContain("Converted from SVG");
    expect(snippets.html).toContain("Novissium");
    expect(snippets.markdown).toContain("CC BY 4.0");
  });

  it("marks CC0 sets as attribution optional", () => {
    const snippets = getIconAttributionSnippets(
      {
        name: "3d Coin (Clay)",
        set: "3dicons",
        author: "Vijay Verma",
        license: "CC0-1.0",
        licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
        sourceUrl: "https://github.com/realvjy/3dicons",
        attributionRequired: false,
        attributionText: "3dicons by Vijay Verma (https://3dicons.co) — CC0 1.0 Public Domain",
      },
      "/icons/3d-coin-clay",
    );
    expect(snippets.attributionRequired).toBe(false);
    expect(snippets.text).toContain("CC0 1.0");
  });

  it("disables ZIP pack downloads if any icon belongs to a non-repackable set", () => {
    const check = checkPackRedistribution(
      [{ set: "original" }, { set: "restricted-pack" }],
      [
        { id: "original", name: "Original", repackAllowed: true },
        { id: "restricted-pack", name: "Restricted Pack", repackAllowed: false },
      ],
    );
    expect(check.allowed).toBe(false);
    expect(check.blockedSets).toEqual(["Restricted Pack"]);
  });
});
