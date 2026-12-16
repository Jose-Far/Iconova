import {
  getAttributionHtml,
  getAttributionText,
  normalizeSiteDomain,
  SITE_NAME,
  SITE_URL,
} from "./site";

export interface SourceAttributionSubject {
  name?: string;
  set?: string;
  author?: string;
  license?: string;
  licenseUrl?: string;
  sourceRepo?: string;
  sourceUrl?: string;
  attributionText?: string;
  attributionHtml?: string;
  attributionRequired?: boolean;
  modifiedNote?: string;
}

export interface AttributionSnippets {
  html: string;
  markdown: string;
  text: string;
  attributionRequired: boolean;
  sourceSummary: string;
}

export function getIconAttributionSnippets(
  subject?: SourceAttributionSubject,
  pagePath?: string,
): AttributionSnippets {
  const siteLink = pagePath ? `${SITE_URL}${pagePath}` : SITE_URL;

  if (!subject || subject.set === "original" || !subject.set) {
    const html = getAttributionHtml();
    const markdown = `[Icons by ${SITE_NAME}](${siteLink})`;
    const text = getAttributionText();
    return {
      html,
      markdown,
      text,
      attributionRequired: true,
      sourceSummary: `${SITE_NAME} Original Collection`,
    };
  }

  const author = subject.author ?? subject.set;
  const licenseName = subject.license ?? "Open Source";
  const licenseUrl = normalizeSiteDomain(subject.licenseUrl) || `${SITE_URL}/license`;
  const sourceUrl = normalizeSiteDomain(subject.sourceUrl) || SITE_URL;
  const attributionRequired = subject.attributionRequired ?? licenseName.includes("CC BY");

  const normalizedRaw = normalizeSiteDomain(subject.attributionText);
  const rawText =
    normalizedRaw ||
    `Icons by ${author} (${sourceUrl}) — ${licenseName} (${licenseUrl}) via ${SITE_NAME} (${siteLink})`;

  const text =
    subject.modifiedNote && !rawText.includes(subject.modifiedNote)
      ? `${rawText} (${subject.modifiedNote})`
      : rawText;

  const normalizedHtml = normalizeSiteDomain(subject.attributionHtml);
  const html =
    normalizedHtml ||
    `Icons by <a href="${sourceUrl}">${author}</a> (<a href="${licenseUrl}">${licenseName}</a>) · Hosted on <a href="${siteLink}">${SITE_NAME}</a>`;

  const markdown = subject.modifiedNote
    ? `[Icons by ${author}](${sourceUrl}) ([${licenseName}](${licenseUrl})) — ${subject.modifiedNote} · Via [${SITE_NAME}](${siteLink})`
    : `[Icons by ${author}](${sourceUrl}) ([${licenseName}](${licenseUrl})) · Via [${SITE_NAME}](${siteLink})`;

  return {
    html,
    markdown,
    text,
    attributionRequired,
    sourceSummary: `${author} · ${licenseName}`,
  };
}

export interface PackSourcePolicy {
  id: string;
  name: string;
  repackAllowed: boolean;
}

export function checkPackRedistribution(
  icons: Array<{ set?: string }>,
  sources: PackSourcePolicy[],
): { allowed: boolean; blockedSets: string[] } {
  const blockedLookup = new Map(
    sources.filter((s) => !s.repackAllowed).map((s) => [s.id, s.name]),
  );

  const blocked = new Set<string>();
  for (const icon of icons) {
    if (icon.set && blockedLookup.has(icon.set)) {
      blocked.add(blockedLookup.get(icon.set)!);
    }
  }

  return {
    allowed: blocked.size === 0,
    blockedSets: Array.from(blocked),
  };
}
