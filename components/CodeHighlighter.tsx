"use client";

import { useMemo } from "react";

interface CodeHighlighterProps {
  code: string;
}

interface Token {
  text: string;
  kind: "comment" | "string" | "keyword" | "tag" | "plain";
}

const TOKEN_RE =
  /(\/\/[^\n]*|<!--[\s\S]*?-->|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:import|from|type|export|function|return|const|interface|extends|null|undefined|true|false)\b|<\/?[A-Za-z0-9:_-]+|\/>|>)/g;

function tokenizeLine(line: string): Token[] {
  const tokens: Token[] = [];
  let lastIndex = 0;

  for (const match of line.matchAll(TOKEN_RE)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, idx), kind: "plain" });
    }
    const text = match[0];
    let kind: Token["kind"] = "plain";
    if (text.startsWith("//") || text.startsWith("<!--")) kind = "comment";
    else if (text.startsWith('"') || text.startsWith("'")) kind = "string";
    else if (text.startsWith("<") || text === ">" || text === "/>") kind = "tag";
    else kind = "keyword";

    tokens.push({ text, kind });
    lastIndex = idx + text.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), kind: "plain" });
  }
  return tokens;
}

const KIND_CLASS: Record<Token["kind"], string> = {
  comment: "text-neutral-400 italic dark:text-neutral-500",
  string: "text-emerald-700 dark:text-emerald-400",
  keyword: "text-violet-700 font-semibold dark:text-violet-400",
  tag: "text-blue-700 dark:text-sky-400",
  plain: "text-neutral-800 dark:text-neutral-200",
};

export function CodeHighlighter({ code }: CodeHighlighterProps) {
  const lines = useMemo(() => code.split("\n"), [code]);

  return (
    <pre className="max-h-72 overflow-auto rounded-2xl border border-neutral-200 bg-neutral-50 p-4 font-mono text-xs leading-6 dark:border-white/10 dark:bg-[#0D0D0D]">
      <code>
        {lines.map((line, i) => (
          <div key={i} className="flex gap-3">
            <span className="w-5 shrink-0 select-none text-right text-neutral-400 dark:text-neutral-600">
              {i + 1}
            </span>
            <span className="whitespace-pre">
              {tokenizeLine(line).map((tok, j) => (
                <span key={j} className={KIND_CLASS[tok.kind]}>
                  {tok.text}
                </span>
              ))}
            </span>
          </div>
        ))}
      </code>
    </pre>
  );
}
