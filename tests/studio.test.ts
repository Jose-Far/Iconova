import { describe, expect, it } from "vitest";
import { svgToRasterBuffer } from "@/lib/studio/raster-export";
import { generateCodeSnippets, toComponentName } from "@/lib/studio/react-codegen";
import {
  customizeSvg,
  SvgValidationError,
  validateSvgInput,
} from "@/lib/studio/svg-editor";

const SAMPLE_STROKE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg>';

describe("SVG Editor & Validation", () => {
  it("applies fill, stroke, strokeWidth, dimensions, padding, and background without mutating input", () => {
    const originalCopy = SAMPLE_STROKE_SVG;
    const customized = customizeSvg(originalCopy, {
      fillColor: "#10B981",
      strokeColor: "#7C3AED",
      strokeWidth: 2.5,
      width: 512,
      height: 512,
      backgroundColor: "#0D0D0D",
      paddingPercent: 15,
      borderRadiusPercent: 20,
    });

    expect(originalCopy).toContain('width="24"');
    expect(customized).toContain('width="512"');
    expect(customized).toContain('height="512"');
    expect(customized).toContain('stroke="#7C3AED"');
    expect(customized).toContain('stroke-width="2.5"');
    expect(customized).toContain('fill="#0D0D0D"');
    expect(customized).toContain('viewBox="-3.6 -3.6 31.2 31.2"');
  });

  it("rejects empty, malformed, and unsafe SVGs with scripts or event handlers", () => {
    expect(() => validateSvgInput("")).toThrow(SvgValidationError);
    expect(() => validateSvgInput("<div>not svg</div>")).toThrow(SvgValidationError);
    expect(() => validateSvgInput("<svg><script>alert(1)</script></svg>")).toThrow(
      SvgValidationError,
    );
    expect(() =>
      validateSvgInput('<svg onload="alert(1)"><path d="M0 0"/></svg>'),
    ).toThrow(SvgValidationError);
  });
});

describe("PNG & WebP Raster Export", () => {
  it("converts customized SVG to valid PNG and WebP buffers at requested dimensions", async () => {
    const svg = customizeSvg(SAMPLE_STROKE_SVG, {
      strokeColor: "#7C3AED",
      width: 256,
      height: 256,
      backgroundColor: "#FFFFFF",
    });

    const png = await svgToRasterBuffer(svg, {
      format: "png",
      width: 256,
      height: 256,
      backgroundColor: "#FFFFFF",
    });
    expect(png.mimeType).toBe("image/png");
    expect(png.buffer.subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    expect(png.buffer.length).toBeGreaterThan(200);

    const webp = await svgToRasterBuffer(svg, {
      format: "webp",
      width: 128,
      height: 128,
    });
    expect(webp.mimeType).toBe("image/webp");
    expect(webp.buffer.subarray(0, 4).toString("ascii")).toBe("RIFF");
    expect(webp.buffer.subarray(8, 12).toString("ascii")).toBe("WEBP");
  });
});

describe("React Code Generator", () => {
  it("generates React TSX, React JSX, Next.js, Tailwind, and Inline SVG snippets with attribution", () => {
    expect(toComponentName("arrow-right")).toBe("ArrowRightIcon");
    expect(toComponentName("0-circle")).toBe("Icon0CircleIcon");

    const snippets = generateCodeSnippets({
      svg: SAMPLE_STROKE_SVG,
      name: "arrow-right",
      attributionComment: "Source: Lucide (ISC)",
    });

    expect(snippets["react-tsx"]).toContain("SVGProps<SVGSVGElement>");
    expect(snippets["react-tsx"]).toContain("strokeWidth=");
    expect(snippets["react-tsx"]).toContain("Source: Lucide (ISC)");
    expect(snippets["react-jsx"]).toContain("export function ArrowRightIcon(props)");
    expect(snippets.nextjs).toContain("ArrowRightIconProps");
    expect(snippets.tailwind).toContain("className=");
    expect(snippets["inline-svg"]).toContain("<!-- Source: Lucide (ISC) -->");
  });
});
