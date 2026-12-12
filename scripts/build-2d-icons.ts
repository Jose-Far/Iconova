import fs from "node:fs";
import path from "node:path";

export interface Icon2DEntry {
  slug: string;
  name: string;
  set: string;
  license: string;
  sourceUrl: string;
  tags: string[];
  svgPath: string;
}

export interface Icon2DSetMeta {
  id: string;
  name: string;
  license: string;
  attributionRequired: boolean;
  sourceRepo: string;
  sourceUrl: string;
  count: number;
}

interface GridacoFileEntry {
  name: string;
  file: string;
  properties?: Record<string, string>;
  tags?: string[];
}

interface GridacoDataJson {
  files?: GridacoFileEntry[];
}

interface IconifyIconData {
  body: string;
  width?: number;
  height?: number;
  left?: number;
  top?: number;
  hidden?: boolean;
}

interface IconifyCollectionJson {
  prefix: string;
  icons: Record<string, IconifyIconData>;
  width?: number;
  height?: number;
  info?: {
    name?: string;
    license?: {
      title?: string;
      spdx?: string;
    };
    author?: {
      name?: string;
      url?: string;
    };
  };
}

const ROOT = process.cwd();
const VENDOR_DIR = path.join(ROOT, "vendor");
const PUBLIC_ICONS_2D_DIR = path.join(ROOT, "public", "icons-2d");
const OUTPUT_JSON = path.join(ROOT, "data", "icons-2d.json");
const OUTPUT_PUBLIC_JSON = path.join(PUBLIC_ICONS_2D_DIR, "index.json");
const OUTPUT_SETS_JSON = path.join(ROOT, "data", "icons-2d-sets.json");

const MAX_PER_SET = 350;

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toTitleName(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function buildTagsFromSlug(slug: string, extraTags: string[] = []): string[] {
  const parts = slug.split("-").filter((p) => p.length > 1);
  const combined = new Set<string>([...parts, ...extraTags.map((t) => t.toLowerCase())]);
  return Array.from(combined).slice(0, 12);
}

function ensureCleanDir(dir: string) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function writeSvgFile(setId: string, slug: string, svgContent: string): string {
  const setDir = path.join(PUBLIC_ICONS_2D_DIR, setId);
  fs.mkdirSync(setDir, { recursive: true });
  const filePath = path.join(setDir, `${slug}.svg`);
  fs.writeFileSync(filePath, svgContent, "utf8");
  return `/icons-2d/${setId}/${slug}.svg`;
}

function main() {
  if (!fs.existsSync(VENDOR_DIR)) {
    throw new Error("Missing /vendor directory. Clone icon repositories first.");
  }

  ensureCleanDir(PUBLIC_ICONS_2D_DIR);

  const seenSlugs = new Set<string>();
  const allIcons: Icon2DEntry[] = [];
  const setsMeta: Icon2DSetMeta[] = [];

  const registerIcon = (
    entry: Omit<Icon2DEntry, "svgPath">,
    svgContent: string,
  ): boolean => {
    if (!entry.slug || seenSlugs.has(entry.slug)) {
      return false;
    }
    if (!svgContent.includes("<svg")) {
      return false;
    }
    seenSlugs.add(entry.slug);
    const svgPath = writeSvgFile(entry.set, entry.slug, svgContent);
    allIcons.push({ ...entry, svgPath });
    return true;
  };

  // 1. Approved sets from vendor/gridaco-icons/dist (MIT / ISC only; excludes svgl brand logos)
  const gridacoSets: Array<{
    dir: string;
    id: string;
    name: string;
    license: string;
    sourceUrl: string;
    filter?: (item: GridacoFileEntry) => boolean;
    normalizeSlug?: (rawName: string) => string;
  }> = [
    {
      dir: "heroicons",
      id: "heroicons",
      name: "Heroicons",
      license: "MIT",
      sourceUrl: "https://github.com/tailwindlabs/heroicons",
      filter: (item) =>
        item.properties?.size === "24" && item.properties?.style === "outline",
    },
    {
      dir: "lucide-icons",
      id: "lucide-icons",
      name: "Lucide Icons",
      license: "ISC",
      sourceUrl: "https://github.com/lucide-icons/lucide",
    },
    {
      dir: "radix-ui-icons",
      id: "radix-ui-icons",
      name: "Radix UI Icons",
      license: "MIT",
      sourceUrl: "https://github.com/radix-ui/icons",
    },
    {
      dir: "octicons",
      id: "octicons",
      name: "GitHub Octicons",
      license: "MIT",
      sourceUrl: "https://github.com/primer/octicons",
      filter: (item) => item.properties?.size === "24",
      normalizeSlug: (rawName) => rawName.replace(/-24$/, ""),
    },
    {
      dir: "phosphor-icons",
      id: "phosphor-icons",
      name: "Phosphor Icons",
      license: "MIT",
      sourceUrl: "https://github.com/phosphor-icons/core",
      filter: (item) => item.properties?.weight === "regular",
    },
  ];

  for (const cfg of gridacoSets) {
    const distDir = path.join(VENDOR_DIR, "gridaco-icons", "dist", cfg.dir);
    const dataPath = path.join(distDir, "data.json");
    if (!fs.existsSync(dataPath)) continue;

    const data = JSON.parse(fs.readFileSync(dataPath, "utf8")) as GridacoDataJson;
    const files = data.files ?? [];
    let added = 0;

    for (const item of files) {
      if (added >= MAX_PER_SET) break;
      if (cfg.filter && !cfg.filter(item)) continue;

      const baseRaw = cfg.normalizeSlug ? cfg.normalizeSlug(item.name) : item.name;
      const slug = toSlug(baseRaw);
      const srcSvg = path.join(distDir, item.file);
      if (!fs.existsSync(srcSvg)) continue;

      const svgContent = fs.readFileSync(srcSvg, "utf8");
      const ok = registerIcon(
        {
          slug,
          name: toTitleName(slug),
          set: cfg.id,
          license: cfg.license,
          sourceUrl: cfg.sourceUrl,
          tags: buildTagsFromSlug(slug, item.tags ?? []),
        },
        svgContent,
      );
      if (ok) added++;
    }

    setsMeta.push({
      id: cfg.id,
      name: cfg.name,
      license: cfg.license,
      attributionRequired: false,
      sourceRepo: "gridaco/icons",
      sourceUrl: cfg.sourceUrl,
      count: added,
    });
  }

  // 2. Approved MIT set from vendor/open-Icons/public/reicon (excludes unclear "doodle" & "brand")
  const reiconDir = path.join(VENDOR_DIR, "open-Icons", "public", "reicon", "outline");
  if (fs.existsSync(reiconDir)) {
    const files = fs
      .readdirSync(reiconDir)
      .filter((f) => f.endsWith(".svg"))
      .sort();
    let added = 0;

    for (const file of files) {
      if (added >= MAX_PER_SET) break;
      const slug = toSlug(file.replace(/\.svg$/i, ""));
      const svgContent = fs.readFileSync(path.join(reiconDir, file), "utf8");
      const ok = registerIcon(
        {
          slug,
          name: toTitleName(slug),
          set: "reicon",
          license: "MIT",
          sourceUrl: "https://github.com/dqev/reicon",
          tags: buildTagsFromSlug(slug, ["reicon", "outline"]),
        },
        svgContent,
      );
      if (ok) added++;
    }

    setsMeta.push({
      id: "reicon",
      name: "ReIcon",
      license: "MIT",
      attributionRequired: false,
      sourceRepo: "shaneholloman/open-Icons",
      sourceUrl: "https://github.com/dqev/reicon",
      count: added,
    });
  }

  // 3. Approved permissive sets from vendor/iconify-icon-sets/json
  // Excludes GPL, CC-BY-SA, MPL, OFL, and CC-BY-NC* sets.
  const iconifySets: Array<{
    file: string;
    id: string;
    name: string;
    license: string;
    attributionRequired: boolean;
    sourceUrl: string;
  }> = [
    {
      file: "tabler.json",
      id: "tabler",
      name: "Tabler Icons",
      license: "MIT",
      attributionRequired: false,
      sourceUrl: "https://github.com/tabler/tabler-icons",
    },
    {
      file: "ri.json",
      id: "remix-icon",
      name: "Remix Icon",
      license: "Apache-2.0",
      attributionRequired: false,
      sourceUrl: "https://github.com/Remix-Design/RemixIcon",
    },
    {
      file: "bi.json",
      id: "bootstrap-icons",
      name: "Bootstrap Icons",
      license: "MIT",
      attributionRequired: false,
      sourceUrl: "https://github.com/twbs/icons",
    },
    {
      file: "iconoir.json",
      id: "iconoir",
      name: "Iconoir",
      license: "MIT",
      attributionRequired: false,
      sourceUrl: "https://github.com/iconoir-icons/iconoir",
    },
    {
      file: "feather.json",
      id: "feather",
      name: "Feather Icons",
      license: "MIT",
      attributionRequired: false,
      sourceUrl: "https://github.com/feathericons/feather",
    },
    {
      file: "carbon.json",
      id: "carbon",
      name: "IBM Carbon Icons",
      license: "Apache-2.0",
      attributionRequired: false,
      sourceUrl: "https://github.com/carbon-design-system/carbon",
    },
    {
      file: "mingcute.json",
      id: "mingcute",
      name: "MingCute Icons",
      license: "Apache-2.0",
      attributionRequired: false,
      sourceUrl: "https://github.com/Richard9394/MingCute",
    },
    {
      file: "solar.json",
      id: "solar",
      name: "Solar Icons",
      license: "CC BY 4.0",
      attributionRequired: true,
      sourceUrl: "https://www.figma.com/community/file/1166831539721848736",
    },
  ];

  for (const cfg of iconifySets) {
    const jsonPath = path.join(VENDOR_DIR, "iconify-icon-sets", "json", cfg.file);
    if (!fs.existsSync(jsonPath)) continue;

    const collection = JSON.parse(
      fs.readFileSync(jsonPath, "utf8"),
    ) as IconifyCollectionJson;
    const defaultWidth = collection.width ?? 24;
    const defaultHeight = collection.height ?? 24;
    let added = 0;

    for (const [rawKey, iconData] of Object.entries(collection.icons)) {
      if (added >= MAX_PER_SET) break;
      if (iconData.hidden) continue;

      const slug = toSlug(rawKey);
      const width = iconData.width ?? defaultWidth;
      const height = iconData.height ?? defaultHeight;
      const left = iconData.left ?? 0;
      const top = iconData.top ?? 0;

      const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} ${top} ${width} ${height}" width="${width}" height="${height}">${iconData.body}</svg>`;

      const ok = registerIcon(
        {
          slug,
          name: toTitleName(slug),
          set: cfg.id,
          license: cfg.license,
          sourceUrl: cfg.sourceUrl,
          tags: buildTagsFromSlug(slug, [cfg.id]),
        },
        svgContent,
      );
      if (ok) added++;
    }

    setsMeta.push({
      id: cfg.id,
      name: cfg.name,
      license: cfg.license,
      attributionRequired: cfg.attributionRequired,
      sourceRepo: "iconify/icon-sets",
      sourceUrl: cfg.sourceUrl,
      count: added,
    });
  }

  allIcons.sort((a, b) => a.name.localeCompare(b.name));

  const serializedIcons = JSON.stringify(allIcons, null, 2);
  fs.mkdirSync(path.dirname(OUTPUT_JSON), { recursive: true });
  fs.writeFileSync(OUTPUT_JSON, serializedIcons, "utf8");
  fs.writeFileSync(OUTPUT_PUBLIC_JSON, JSON.stringify(allIcons), "utf8");
  fs.writeFileSync(OUTPUT_SETS_JSON, JSON.stringify(setsMeta, null, 2), "utf8");

  console.log(
    `Built ${allIcons.length} unique 2D icons across ${setsMeta.length} approved sets.`,
  );
  for (const set of setsMeta) {
    console.log(`  - ${set.id} (${set.license}): ${set.count} icons`);
  }
}

main();
