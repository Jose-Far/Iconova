import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/assets/route";

describe("GET /api/assets API contract", () => {
  it("returns paginated assets with backward-compatible fields", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/assets?dimension=2d&q=arrow&limit=5&page=1",
    );
    const res = await GET(req);
    expect(res.status).toBe(200);

    const body = (await res.json()) as {
      items: unknown[];
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      hasMore: boolean;
      facets: { collections: unknown[]; formats: string[] };
      suggestions: string[];
    };

    expect(body.items.length).toBeLessThanOrEqual(5);
    expect(body.total).toBeGreaterThan(0);
    expect(body.page).toBe(1);
    expect(body.limit).toBe(5);
    expect(typeof body.totalPages).toBe("number");
    expect(typeof body.hasMore).toBe("boolean");
    expect(Array.isArray(body.facets.collections)).toBe(true);
    expect(Array.isArray(body.suggestions)).toBe(true);
  });

  it("rejects invalid query parameters with 400", async () => {
    const req = new NextRequest("http://localhost:3000/api/assets?format=exe&limit=999");
    const res = await GET(req);
    expect(res.status).toBe(400);
  });
});
