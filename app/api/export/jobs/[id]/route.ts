import { NextResponse, type NextRequest } from "next/server";
import { getBulkExportJob } from "@/lib/export/export-jobs";

interface JobRouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: JobRouteParams) {
  const { id } = await params;
  const job = getBulkExportJob(id);

  if (!job) {
    return NextResponse.json({ error: "Export job not found" }, { status: 404 });
  }

  const shouldDownload = request.nextUrl.searchParams.get("download") === "1";

  if (shouldDownload) {
    if (job.status !== "ready" || !job.buffer) {
      return NextResponse.json(
        { error: "Archive is not ready for download yet", status: job.status },
        { status: 409 },
      );
    }

    return new NextResponse(new Uint8Array(job.buffer), {
      status: 200,
      headers: {
        "Content-Type": job.mimeType,
        "Content-Disposition": `attachment; filename="${job.fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return NextResponse.json(
    {
      jobId: job.id,
      status: job.status,
      format: job.format,
      total: job.total,
      processed: job.processed,
      fileName: job.fileName,
      sizeBytes: job.sizeBytes,
      error: job.error,
      downloadUrl:
        job.status === "ready" ? `/api/export/jobs/${job.id}?download=1` : null,
      createdAt: job.createdAt,
      completedAt: job.completedAt,
    },
    { status: 200 },
  );
}
