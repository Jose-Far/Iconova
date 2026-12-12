"use client";

import { useState } from "react";
import Link from "next/link";
import { Code2, FileText } from "lucide-react";
import { getAttributionHtml, getAttributionText, SITE_NAME } from "@/lib/site";
import { CopyButton } from "./CopyButton";

interface AttributionBoxProps {
  compact?: boolean;
  title?: string;
}

type SnippetTab = "html" | "text";

export function AttributionBox({
  compact = false,
  title = "Free with Attribution",
}: AttributionBoxProps) {
  const [activeTab, setActiveTab] = useState<SnippetTab>("html");
  const htmlSnippet = getAttributionHtml();
  const textSnippet = getAttributionText();
  const activeSnippet = activeTab === "html" ? htmlSnippet : textSnippet;

  return (
    <div
      className={`rounded-2xl border border-neutral-200/90 bg-neutral-50/90 dark:border-white/10 dark:bg-[#111111] ${
        compact ? "p-4" : "p-5 sm:p-6"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[#121212] dark:text-white">
            {title}
          </h3>
          <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
            Free for personal &amp; commercial projects. Add a visible credit link to{" "}
            <Link
              href="/license"
              className="font-medium text-violet-600 underline decoration-violet-500/40 underline-offset-2 hover:text-violet-500 dark:text-violet-400"
            >
              {SITE_NAME}
            </Link>
            .
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Attribution snippet format"
          className="inline-flex rounded-xl border border-neutral-200 bg-white p-1 dark:border-white/12 dark:bg-[#191919]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "html"}
            onClick={() => setActiveTab("html")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
              activeTab === "html"
                ? "bg-[#121212] text-white dark:bg-white dark:text-[#121212]"
                : "text-neutral-600 hover:text-[#121212] dark:text-neutral-400 dark:hover:text-white"
            }`}
          >
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            HTML
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "text"}
            onClick={() => setActiveTab("text")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
              activeTab === "text"
                ? "bg-[#121212] text-white dark:bg-white dark:text-[#121212]"
                : "text-neutral-600 hover:text-[#121212] dark:text-neutral-400 dark:hover:text-white"
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Plain Text
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <pre className="overflow-x-auto rounded-xl border border-neutral-200 bg-white px-3.5 py-2.5 font-mono text-xs text-neutral-800 dark:border-white/10 dark:bg-[#0D0D0D] dark:text-neutral-200">
          <code>{activeSnippet}</code>
        </pre>
        <CopyButton
          text={activeSnippet}
          label={activeTab === "html" ? "Copy HTML" : "Copy Text"}
          className="shrink-0 justify-center"
        />
      </div>
    </div>
  );
}
