import sharp from "sharp";
import { validateSvgInput } from "@/lib/studio/svg-editor";

export type RasterExportFormat = "png" | "webp";

export interface RasterExportOptions {
  format: RasterExportFormat;
  width: number;
  height: number;
  backgroundColor?: string;
}

export async function svgToRasterBuffer(
  svgText: string,
  options: RasterExportOptions,
): Promise<{ buffer: Buffer; mimeType: string; width: number; height: number }> {
  const validSvg = validateSvgInput(svgText);
  const width = Math.min(2048, Math.max(16, Math.round(options.width)));
  const height = Math.min(2048, Math.max(16, Math.round(options.height)));

  // High density ensures crisp SVG-to-raster scaling even from 24x24 viewBoxes
  const density = Math.min(
    600,
    Math.max(144, Math.round((Math.max(width, height) / 24) * 72)),
  );

  const pipeline = sharp(Buffer.from(validSvg, "utf8"), { density }).resize(
    width,
    height,
    {
      fit: "contain",
      background:
        options.backgroundColor && options.backgroundColor !== "transparent"
          ? options.backgroundColor
          : { r: 0, g: 0, b: 0, alpha: 0 },
    },
  );

  if (options.format === "webp") {
    const buffer = await pipeline.webp({ quality: 92 }).toBuffer();
    return { buffer, mimeType: "image/webp", width, height };
  }

  const buffer = await pipeline.png({ compressionLevel: 9 }).toBuffer();
  return { buffer, mimeType: "image/png", width, height };
}
