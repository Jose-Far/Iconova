import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET as getAssetsRoute } from "@/app/api/assets/route";
import {
  computeFacetedCatalog,
  groupIconsByVariant,
  normalizeDisplayName,
} from "@/lib/catalog";
import { getAllIconSummaries, getCategories, getIconsBySet } from "@/lib/icons";
import { getAll2DIcons } from "@/lib/icons-2d";

describe("Catalog integrity: published visibility, variant grouping, and exact counts", () => {
  it("hides unpublished Original placeholders from public listings and reconciles 2790 published records", () => {
    const published = getAllIconSummaries();
    expect(published.length).toBe(2790);
    expect(getIconsBySet("original").length).toBe(0);

    const threeDIcons = published.filter((i) => i.set === "3dicons");
    const iconsoukIcons = published.filter((i) => i.set === "iconsouk-soft-3d");
    expect(threeDIcons.length).toBe(240);
    expect(iconsoukIcons.length).toBe(2550);
  });

  it("groups 3dicons Clay/Color finishes into one card per stem and keeps All == sum(chips) == Showing", () => {
    const published = getAllIconSummaries();
    const grouped = groupIconsByVariant(published);

    // 120 unique 3dicons stems + 2550 iconsouk icons = 2670 grouped cards
    expect(grouped.length).toBe(2670);

    const allCategories = getCategories();
    const facetedAll = computeFacetedCatalog({
      items: grouped,
      selectedFacet: "all",
      getFacet: (g) => g.primary.category,
      matchesFilter: () => true,
    });

    const chipSum = allCategories.reduce(
      (sum, cat) => sum + (facetedAll.facetCounts[cat.slug] ?? 0),
      0,
    );
    expect(facetedAll.allCount).toBe(2670);
    expect(chipSum).toBe(facetedAll.allCount);
    expect(facetedAll.filtered.length).toBe(facetedAll.allCount);

    // Filtered search also keeps All == sum(chips) == Showing
    const facetedFinance = computeFacetedCatalog({
      items: grouped,
      selectedFacet: "finance",
      getFacet: (g) => g.primary.category,
      matchesFilter: (g) => g.displayName.toLowerCase().includes("coin"),
    });
    const searchedChipSum = Object.values(facetedFinance.facetCounts).reduce(
      (a, b) => a + b,
      0,
    );
    expect(searchedChipSum).toBe(facetedFinance.allCount);
    expect(facetedFinance.filtered.length).toBe(
      facetedFinance.facetCounts["finance"] ?? 0,
    );
  });

  it("leaves zero icons in General and fixes typos and variant suffixes in display names", () => {
    const published = getAllIconSummaries();
    const generalIcons = published.filter((i) => i.category === "general");
    expect(generalIcons).toEqual([]);

    for (const icon of published) {
      const clean = normalizeDisplayName(icon.name);
      expect(clean).not.toMatch(/\((Clay|Color)\)/i);
      expect(clean).not.toMatch(/\bCalender\b|\bSheild\b/);
    }
  });

  it("keeps 2D API facet collection counts synchronized with filtered totals", async () => {
    const total2D = getAll2DIcons().length;
    const allReq = new NextRequest("http://localhost:3000/api/assets?dimension=2d&limit=10");
    const allRes = await getAssetsRoute(allReq);
    const allBody = (await allRes.json()) as {
      total: number;
      facets: { collections: Array<{ id: string; count: number }> };
    };
    expect(allBody.total).toBe(total2D);
    expect(
      allBody.facets.collections.reduce((sum, c) => sum + c.count, 0),
    ).toBe(allBody.total);

    const qReq = new NextRequest(
      "http://localhost:3000/api/assets?dimension=2d&q=arrow&limit=10",
    );
    const qRes = await getAssetsRoute(qReq);
    const qBody = (await qRes.json()) as {
      total: number;
      facets: { collections: Array<{ id: string; count: number }> };
    };
    expect(
      qBody.facets.collections.reduce((sum, c) => sum + c.count, 0),
    ).toBe(qBody.total);
  });
});
