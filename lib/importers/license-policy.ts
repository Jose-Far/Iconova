export interface LicenseEvaluation {
  allowed: boolean;
  spdxId: string;
  attributionRequired: boolean;
  attributionText: string;
  reason?: string;
}

const LICENSE_ALIASES: Record<string, string> = {
  mit: "MIT",
  "mit license": "MIT",
  "mit-0": "MIT-0",
  isc: "ISC",
  "isc license": "ISC",
  "apache 2.0": "Apache-2.0",
  "apache-2.0": "Apache-2.0",
  "bsd 2-clause": "BSD-2-Clause",
  "bsd-2-clause": "BSD-2-Clause",
  "bsd 3-clause": "BSD-3-Clause",
  "bsd-3-clause": "BSD-3-Clause",
  unlicense: "Unlicense",
  cc0: "CC0-1.0",
  "cc0 1.0": "CC0-1.0",
  "cc0-1.0": "CC0-1.0",
  "cc by 3.0": "CC-BY-3.0",
  "cc-by-3.0": "CC-BY-3.0",
  "cc by 4.0": "CC-BY-4.0",
  "cc-by-4.0": "CC-BY-4.0",
};

const PERMISSIVE_RULES: Record<
  string,
  { attributionRequired: boolean; summary: string }
> = {
  MIT: {
    attributionRequired: false,
    summary: "MIT License — retain copyright and license notice.",
  },
  "MIT-0": {
    attributionRequired: false,
    summary: "MIT No Attribution.",
  },
  ISC: {
    attributionRequired: false,
    summary: "ISC License — retain copyright and license notice.",
  },
  "Apache-2.0": {
    attributionRequired: false,
    summary: "Apache 2.0 — retain license notice and state changes.",
  },
  "BSD-2-Clause": {
    attributionRequired: false,
    summary: "BSD 2-Clause — retain copyright and license notice.",
  },
  "BSD-3-Clause": {
    attributionRequired: false,
    summary: "BSD 3-Clause — retain copyright and license notice.",
  },
  Unlicense: {
    attributionRequired: false,
    summary: "Public domain dedication (Unlicense).",
  },
  "CC0-1.0": {
    attributionRequired: false,
    summary: "CC0 1.0 Public Domain Dedication.",
  },
  "CC-BY-3.0": {
    attributionRequired: true,
    summary: "CC BY 3.0 — visible attribution to original author required.",
  },
  "CC-BY-4.0": {
    attributionRequired: true,
    summary: "CC BY 4.0 — visible attribution to original author required.",
  },
};

const BLOCKED_PATTERNS: Array<{ pattern: RegExp; reason: string }> = [
  {
    pattern: /\bnc\b|non-?commercial/i,
    reason: "Non-commercial restriction (NC) blocks commercial use.",
  },
  {
    pattern: /\bsa\b|share-?alike/i,
    reason: "Share-alike (SA) copyleft requires derivative relicensing.",
  },
  {
    pattern: /\bgpl|agpl|lgpl/i,
    reason: "Copyleft GPL-family license is excluded from asset redistribution.",
  },
  {
    pattern: /\bmpl/i,
    reason: "Mozilla Public License (MPL) is excluded from asset redistribution.",
  },
  {
    pattern: /\bofl|open font/i,
    reason: "SIL Open Font License (OFL) has standalone selling/bundling restrictions.",
  },
  {
    pattern: /proprietary|all rights reserved|unknown|free\b/i,
    reason: "License is missing, proprietary, or ambiguous.",
  },
];

export function canonicalizeSpdx(rawLicense: string): string {
  const cleaned = rawLicense.trim();
  const alias = LICENSE_ALIASES[cleaned.toLowerCase()];
  return alias ?? cleaned;
}

export function evaluateLicensePolicy(input: {
  licenseIdentifier: string;
  redistributionAllowed?: boolean;
  collectionName: string;
  repoUrl: string;
  attributionRequirements?: string;
}): LicenseEvaluation {
  if (input.redistributionAllowed === false) {
    return {
      allowed: false,
      spdxId: input.licenseIdentifier || "Unknown",
      attributionRequired: false,
      attributionText: "",
      reason: "Upstream repository explicitly disallows redistribution.",
    };
  }

  const raw = (input.licenseIdentifier || "").trim();
  if (!raw) {
    return {
      allowed: false,
      spdxId: "Unknown",
      attributionRequired: false,
      attributionText: "",
      reason: "Missing license identifier.",
    };
  }

  const spdxId = canonicalizeSpdx(raw);
  const rule = PERMISSIVE_RULES[spdxId];

  if (!rule) {
    const blocked = BLOCKED_PATTERNS.find((b) => b.pattern.test(raw));
    return {
      allowed: false,
      spdxId,
      attributionRequired: false,
      attributionText: "",
      reason: blocked?.reason ?? `Unapproved or unclear license: "${raw}".`,
    };
  }

  const attributionText =
    input.attributionRequirements?.trim() ||
    `${input.collectionName} (${spdxId}) — ${input.repoUrl}`;

  return {
    allowed: true,
    spdxId,
    attributionRequired: rule.attributionRequired,
    attributionText,
  };
}
