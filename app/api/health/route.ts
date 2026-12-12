import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { assetRepository } from "@/lib/repositories/asset-repository";

export async function GET() {
  try {
    const env = getServerEnv();
    const counts = await assetRepository.getCounts();
    return NextResponse.json(
      {
        status: "ok",
        backend: env.ASSET_BACKEND,
        counts,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/health failed:", error);
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
