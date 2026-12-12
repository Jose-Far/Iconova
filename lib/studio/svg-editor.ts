export interface SvgCustomizationOptions {
  fillColor: string;
  strokeColor: string;
  strokeWidth: number | "original";
  width: number;
  height: number;
  backgroundColor: string;
  paddingPercent: number;
  borderRadiusPercent: number;
}

export const DEFAULT_SVG_CUSTOMIZATION: SvgCustomizationOptions = {
  fillColor: "original",
  strokeColor: "original",
  strokeWidth: "original",
  width: 256,
  height: 256,
  backgroundColor: "transparent",
  paddingPercent: 0,
  borderRadiusPercent: 16,
};

export class SvgValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SvgValidationError";
  }
}

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

export function isValidHexColor(value: string): boolean {
  return HEX_COLOR_RE.test(value.trim());
}

export function validateSvgInput(svg: string): string {
  const trimmed = svg.trim();
  if (!trimmed) {
    throw new SvgValidationError("SVG input is empty.");
  }
  if (!/<svg[\s>]/i.test(trimmed) || !/<\/svg>/i.test(trimmed)) {
    throw new SvgValidationError("Invalid SVG markup: missing <svg>...</svg> root.");
  }
  if (/<script[\s>]/i.test(trimmed) || /<\/script>/i.test(trimmed)) {
    throw new SvgValidationError("Unsafe SVG rejected: <script> tags are not allowed.");
  }
  if (/\son[a-z]+\s*=/i.test(trimmed) || /javascript:/i.test(trimmed)) {
    throw new SvgValidationError(
      "Unsafe SVG rejected: inline event handlers or javascript: URLs are not allowed.",
    );
  }
  if (/<foreignObject[\s>]/i.test(trimmed)) {
    throw new SvgValidationError(
      "Unsupported SVG element: <foreignObject> is not allowed.",
    );
  }
  return trimmed;
}

function parseViewBox(openTag: string): [number, number, number, number] {
  const vbMatch = openTag.match(/viewBox=["']([^"']+)["']/i);
  if (vbMatch) {
    const nums = vbMatch[1]
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (nums.length === 4 && nums.every((n) => Number.isFinite(n))) {
      return [nums[0], nums[1], Math.max(1, nums[2]), Math.max(1, nums[3])];
    }
  }
  const wMatch = openTag.match(/\bwidth=["'](\d+(?:\.\d+)?)/i);
  const hMatch = openTag.match(/\bheight=["'](\d+(?:\.\d+)?)/i);
  return [
    0,
    0,
    wMatch ? Math.max(1, Number(wMatch[1])) : 24,
    hMatch ? Math.max(1, Number(hMatch[1])) : 24,
  ];
}

function upsertAttr(openTag: string, attr: string, value: string): string {
  const attrRe = new RegExp(`\\s${attr}=["'][^"']*["']`, "i");
  if (attrRe.test(openTag)) {
    return openTag.replace(attrRe, ` ${attr}="${value}"`);
  }
  return openTag.replace(/>$/, ` ${attr}="${value}">`);
}

export function customizeSvg(
  originalSvg: string,
  partial: Partial<SvgCustomizationOptions>,
): string {
  const cleanSvg = validateSvgInput(originalSvg);
  const opts: SvgCustomizationOptions = {
    ...DEFAULT_SVG_CUSTOMIZATION,
    ...partial,
  };

  const width = Math.min(2048, Math.max(16, Math.round(opts.width)));
  const height = Math.min(2048, Math.max(16, Math.round(opts.height)));
  const paddingPercent = Math.min(35, Math.max(0, opts.paddingPercent));

  const openTagMatch = cleanSvg.match(/<svg\b[^>]*>/i);
  if (!openTagMatch) {
    throw new SvgValidationError("Missing <svg> opening tag.");
  }

  const rawOpenTag = openTagMatch[0];
  const openTagIndex = openTagMatch.index ?? 0;
  const closeIndex = cleanSvg.lastIndexOf("</svg>");
  let inner = cleanSvg.slice(openTagIndex + rawOpenTag.length, closeIndex);

  const [vx, vy, vw, vh] = parseViewBox(rawOpenTag);
  const padX = (vw * paddingPercent) / 100;
  const padY = (vh * paddingPercent) / 100;
  const nextVx = Number((vx - padX).toFixed(2));
  const nextVy = Number((vy - padY).toFixed(2));
  const nextVw = Number((vw + padX * 2).toFixed(2));
  const nextVh = Number((vh + padY * 2).toFixed(2));

  let nextOpenTag = upsertAttr(rawOpenTag, "width", String(width));
  nextOpenTag = upsertAttr(nextOpenTag, "height", String(height));
  nextOpenTag = upsertAttr(
    nextOpenTag,
    "viewBox",
    `${nextVx} ${nextVy} ${nextVw} ${nextVh}`,
  );
  if (!/\sxmlns=/i.test(nextOpenTag)) {
    nextOpenTag = upsertAttr(nextOpenTag, "xmlns", "http://www.w3.org/2000/svg");
  }

  // Apply fill color override without clobbering explicit fill="none" stroke icons
  if (opts.fillColor !== "original" && isValidHexColor(opts.fillColor)) {
    const fillHex = opts.fillColor.trim();
    inner = inner.replace(/fill=["'](?!none\b)[^"']*["']/gi, `fill="${fillHex}"`);
    const hasStrokeNoneOrStroke =
      /\bstroke=/i.test(nextOpenTag) || /\bstroke=/i.test(inner);
    if (!hasStrokeNoneOrStroke || /\bfill=["']currentColor["']/i.test(nextOpenTag)) {
      nextOpenTag = upsertAttr(nextOpenTag, "fill", fillHex);
    } else if (!/\bfill=/i.test(nextOpenTag)) {
      nextOpenTag = upsertAttr(nextOpenTag, "fill", fillHex);
    }
  }

  // Apply stroke color override
  if (opts.strokeColor !== "original" && isValidHexColor(opts.strokeColor)) {
    const strokeHex = opts.strokeColor.trim();
    inner = inner.replace(/stroke=["'](?!none\b)[^"']*["']/gi, `stroke="${strokeHex}"`);
    if (/\bstroke=/i.test(nextOpenTag)) {
      nextOpenTag = upsertAttr(nextOpenTag, "stroke", strokeHex);
    }
    inner = inner.replace(/currentColor/g, strokeHex);
  } else if (opts.fillColor !== "original" && isValidHexColor(opts.fillColor)) {
    inner = inner.replace(/currentColor/g, opts.fillColor.trim());
  }

  // Apply stroke width override
  if (opts.strokeWidth !== "original" && Number.isFinite(opts.strokeWidth)) {
    const sw = String(Math.min(6, Math.max(0.25, Number(opts.strokeWidth.toFixed(2)))));
    inner = inner.replace(/stroke-width=["'][^"']*["']/gi, `stroke-width="${sw}"`);
    if (
      /\bstroke-width=/i.test(nextOpenTag) ||
      /\bstroke=/i.test(nextOpenTag) ||
      /\bstroke=/i.test(inner)
    ) {
      nextOpenTag = upsertAttr(nextOpenTag, "stroke-width", sw);
    }
  }

  // Optional background rect
  let backdrop = "";
  if (opts.backgroundColor !== "transparent" && isValidHexColor(opts.backgroundColor)) {
    const rx = Number(
      (
        (Math.min(nextVw, nextVh) * Math.min(50, Math.max(0, opts.borderRadiusPercent))) /
        100
      ).toFixed(2),
    );
    backdrop = `<rect x="${nextVx}" y="${nextVy}" width="${nextVw}" height="${nextVh}" rx="${rx}" fill="${opts.backgroundColor.trim()}" />`;
  }

  return `${nextOpenTag}${backdrop}${inner}</svg>`;
}
