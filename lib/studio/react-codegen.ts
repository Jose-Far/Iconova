import { validateSvgInput } from "@/lib/studio/svg-editor";

export type ReactCodeFormat =
  "react-tsx" | "react-jsx" | "nextjs" | "inline-svg" | "tailwind";

export interface ReactCodegenInput {
  svg: string;
  name: string;
  attributionComment?: string;
}

const ATTR_MAP: Array<[RegExp, string]> = [
  [/\bstroke-width=/g, "strokeWidth="],
  [/\bstroke-linecap=/g, "strokeLinecap="],
  [/\bstroke-linejoin=/g, "strokeLinejoin="],
  [/\bstroke-dasharray=/g, "strokeDasharray="],
  [/\bstroke-dashoffset=/g, "strokeDashoffset="],
  [/\bstroke-miterlimit=/g, "strokeMiterlimit="],
  [/\bstroke-opacity=/g, "strokeOpacity="],
  [/\bfill-rule=/g, "fillRule="],
  [/\bfill-opacity=/g, "fillOpacity="],
  [/\bclip-rule=/g, "clipRule="],
  [/\bclip-path=/g, "clipPath="],
  [/\bstop-color=/g, "stopColor="],
  [/\bstop-opacity=/g, "stopOpacity="],
  [/\bxmlns:xlink=/g, "xmlnsXlink="],
  [/\bclass=/g, "className="],
];

export function toComponentName(rawName: string): string {
  const cleaned = rawName
    .replace(/[^a-zA-Z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join("");
  const base = cleaned || "Custom";
  return /^[0-9]/.test(base) ? `Icon${base}Icon` : `${base}Icon`;
}

export function svgToJsxMarkup(svg: string, extraSpread = "{...props}"): string {
  const valid = validateSvgInput(svg);
  let jsx = valid;
  for (const [pattern, replacement] of ATTR_MAP) {
    jsx = jsx.replace(pattern, replacement);
  }
  if (extraSpread) {
    jsx = jsx.replace(/<svg\b([^>]*)>/i, `<svg$1 ${extraSpread}>`);
  }
  return jsx;
}

export function generateCodeSnippets(
  input: ReactCodegenInput,
): Record<ReactCodeFormat, string> {
  const validSvg = validateSvgInput(input.svg);
  const componentName = toComponentName(input.name);
  const creditLine = input.attributionComment ? `// ${input.attributionComment}\n` : "";

  const jsxWithProps = svgToJsxMarkup(validSvg, "{...props}");
  const jsxWithTailwind = svgToJsxMarkup(
    validSvg,
    'className="h-8 w-8 text-violet-500 transition-transform hover:scale-105"',
  );

  return {
    "react-tsx": `${creditLine}import type { SVGProps } from "react";

export function ${componentName}(props: SVGProps<SVGSVGElement>) {
  return (
    ${jsxWithProps}
  );
}`,
    "react-jsx": `${creditLine}export function ${componentName}(props) {
  return (
    ${jsxWithProps}
  );
}`,
    nextjs: `${creditLine}import type { SVGProps } from "react";

interface ${componentName}Props extends SVGProps<SVGSVGElement> {
  title?: string;
}

export function ${componentName}({ title, ...props }: ${componentName}Props) {
  return (
    <span className="inline-flex items-center" aria-hidden={title ? undefined : true}>
      ${jsxWithProps}
      {title ? <span className="sr-only">{title}</span> : null}
    </span>
  );
}`,
    "inline-svg": input.attributionComment
      ? `<!-- ${input.attributionComment} -->\n${validSvg}`
      : validSvg,
    tailwind: `${creditLine}export function ${componentName}Preview() {
  return (
    <div className="inline-flex items-center justify-center rounded-2xl border border-neutral-200 bg-white p-3 dark:border-white/10 dark:bg-neutral-900">
      ${jsxWithTailwind}
    </div>
  );
}`,
  };
}
