"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { requestAuth, onAuthIntent } from "@/components/auth-gate";
import { FirstVisitHint } from "@/components/first-visit-hint";
import { getVisitorFingerprint } from "@/lib/fingerprint";

type ChatMessage = { role: "user" | "model"; text: string };

const STARTER_CHIPS = [
  "لخّص لي الفكرة الأساسية في نقاط",
  "ما أهم دليل أو مثال في المقال؟",
  "كيف أطبّق هذه الفكرة عمليًا؟",
];

function BrandIcon({ href }: { href: string }) {
  const lower = href.toLowerCase();
  const base = { width: 13, height: 13, viewBox: "0 0 24 24", "aria-hidden": true as const };

  if (lower.startsWith("mailto:")) {
    return (
      <svg {...base} className="shrink-0" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-10 6L2 7" />
      </svg>
    );
  }
  if (/wa\.me|whatsapp\.com/.test(lower)) {
    return (
      <svg {...base} fill="currentColor" className="shrink-0 text-[#16a34a] dark:text-[#4ade80]">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
      </svg>
    );
  }
  if (/t\.me|telegram\.me|telegram\.org/.test(lower)) {
    return (
      <svg {...base} fill="currentColor" className="shrink-0 text-[#0284c7] dark:text-[#38bdf8]">
        <path d="M21.9 4.3c.3-1.2-.5-1.8-1.6-1.4L2.9 9.7c-1.2.5-1.2 1.2-.2 1.5l4.5 1.4 10.4-6.5c.5-.3.9-.1.6.2L9.7 13.9l-.3 4.8c.4 0 .6-.2.9-.5l2.2-2.1 4.5 3.3c.8.5 1.4.2 1.6-.8l3.3-14.3Z" />
      </svg>
    );
  }
  if (/facebook\.com|fb\.com|fb\.watch/.test(lower)) {
    return (
      <svg {...base} fill="currentColor" className="shrink-0 text-[#1877f2] dark:text-[#60a5fa]">
        <path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12Z" />
      </svg>
    );
  }
  if (/instagram\.com/.test(lower)) {
    return (
      <svg {...base} fill="none" stroke="currentColor" strokeWidth="2.1" className="shrink-0 text-[#db2777] dark:text-[#f472b6]">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (/youtube\.com|youtu\.be/.test(lower)) {
    return (
      <svg {...base} fill="currentColor" className="shrink-0 text-[#dc2626] dark:text-[#f87171]">
        <path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8ZM10 15V9l5.2 3L10 15Z" />
      </svg>
    );
  }
  if (/tiktok\.com/.test(lower)) {
    return (
      <svg {...base} className="shrink-0" fill="currentColor">
        <path d="M19.6 6.7a4.8 4.8 0 0 1-3.4-1.6 4.7 4.7 0 0 1-1.3-3.1h-3.1v13.2a2.6 2.6 0 1 1-2.6-2.6c.3 0 .6 0 .8.1V9.5a5.7 5.7 0 1 0 4.9 5.7V8.6a7.8 7.8 0 0 0 4.7 1.5V6.7Z" />
      </svg>
    );
  }
  if (/github\.com/.test(lower)) {
    return (
      <svg {...base} className="shrink-0" fill="currentColor">
        <path d="M12 1.5A10.5 10.5 0 0 0 8.7 22c.5.1.7-.2.7-.5v-1.8c-2.9.6-3.5-1.4-3.5-1.4-.5-1.2-1.2-1.5-1.2-1.5-.9-.7.1-.7.1-.7 1 .1 1.6 1.1 1.6 1.1.9 1.6 2.5 1.1 3.1.9.1-.7.4-1.1.7-1.4-2.3-.3-4.8-1.2-4.8-5.1 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .9-.3 2.8 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.7.7 1 1.6 1 2.7 0 3.9-2.4 4.8-4.7 5.1.4.3.7.9.7 1.9V21.5c0 .3.2.6.7.5A10.5 10.5 0 0 0 12 1.5Z" />
      </svg>
    );
  }
  if (/dev\.to/.test(lower)) {
    return (
      <svg {...base} className="shrink-0" fill="currentColor">
        <path d="M7.4 10.7c-.2-.2-.5-.3-.9-.3h-1v3.2h1c.4 0 .7-.1.9-.3.2-.2.3-.6.3-1.3s-.1-1.1-.3-1.3ZM20 3H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM9.2 14.5c-.5.5-1.2.8-2.2.8H4V8.7h3c1 0 1.7.3 2.2.8.5.5.7 1.4.7 2.5s-.2 2-.7 2.5Zm5.2-4.2h-2.5v1.1h1.8V13h-1.8v1.1h2.5v1.2h-3.1c-.4 0-.7-.3-.7-.7V9.4c0-.4.3-.7.7-.7h3.1v1.6Zm4.2 4.4c-.2.5-.7.7-1.2.5s-.5-.2-.6-.5L15 8.7h1.5l1.3 4.6 1.3-4.6h1.5l-2 6Z" />
      </svg>
    );
  }
  if (/snapchat\.com/.test(lower)) {
    return (
      <svg {...base} fill="currentColor" className="shrink-0 text-[#ca8a04] dark:text-[#facc15]">
        <path d="M12.1 2c-2.6 0-4.9 1.6-5.2 4.4-.1 1 0 2.1.1 3l-.9-.4c-.5-.2-1.1 0-1.2.5s.1.9.6 1.1l1.4.5c-.5 1.7-1.6 3.1-3.3 3.7-.4.1-.6.6-.4 1 .2.5 1 .9 2.2 1.1.1.2.2.8.5 1 .3.2.8.1 1.4.1 1.1 0 1.8.8 2.8 1.2a3.3 3.3 0 0 0 3.7 0c1-.4 1.7-1.2 2.8-1.2.6 0 1.1.1 1.4-.1.3-.2.4-.8.5-1 1.2-.2 2-.6 2.2-1.1.2-.4 0-.9-.4-1-1.7-.6-2.8-2-3.3-3.7l1.4-.5c.5-.2.7-.6.6-1.1s-.7-.7-1.2-.5l-.9.4c.1-.9.2-2 .1-3-.3-2.8-2.6-4.4-5.1-4.4Z" />
      </svg>
    );
  }
  if (/linkedin\.com/.test(lower)) {
    return (
      <svg {...base} fill="currentColor" className="shrink-0 text-[#0a66c2] dark:text-[#60a5fa]">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
      </svg>
    );
  }
  if (/x\.com|twitter\.com/.test(lower)) {
    return (
      <svg {...base} className="shrink-0" fill="currentColor">
        <path d="M18.2 2.25h3.3l-7.2 8.26L22.8 21.75h-6.7l-5.2-6.83-6 6.83H1.6l7.7-8.84L1.2 2.25h6.8l4.7 6.24 5.5-6.24Zm-1.2 17.5h1.8L7.1 4.13H5.1L17 19.75Z" />
      </svg>
    );
  }
  return (
    <svg {...base} className="shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" />
    </svg>
  );
}

function MiniMarkdown({ text, onNavigate }: { text: string; onNavigate?: () => void }) {
  const nodes: React.ReactNode[] = [];
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let bullets: string[] = [];
  let ordered = false;
  let quoteLines: string[] = [];
  let tableRows: string[][] = [];

  const renderLinksAndText = (chunk: string, keyPrefix: string): React.ReactNode[] => {
    const pattern = /(\[\[(?:مقال|قسم)\|[^|\]]+\|[^\]]+\]\]|\[[^\]]+\]\((?:https?:\/\/|mailto:)[^\s)]+\)|https?:\/\/[^\s<>()]+|mailto:[^\s<>()]+)/g;
    const parts = chunk.split(pattern);
    return parts.filter(Boolean).map((part, idx) => {
      const inlineArt = part.match(/^\[\[مقال\|([^|\]]+)\|([^\]]+)\]\]$/);
      if (inlineArt) {
        const slug = inlineArt[1].trim();
        const title = inlineArt[2].trim();
        return (
          <Link
            key={`${keyPrefix}-iart-${idx}`}
            href={`/article/${encodeURIComponent(slug)}`}
            prefetch={true}
            onClick={(e) => {
              e.stopPropagation();
              onNavigate?.();
            }}
            className="mx-0.5 inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-0.5 align-baseline text-[12px] font-bold transition-colors hover:border-(--accent) hover:bg-(--accent-soft)"
            style={{
              color: "var(--accent-strong)",
              borderColor: "color-mix(in srgb, var(--accent) 40%, var(--border))",
              background: "var(--surface)",
            }}
          >
            <span className="truncate">«{title}»</span>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
              <path d="M19 12H5" />
              <path d="m11 6-6 6 6 6" />
            </svg>
          </Link>
        );
      }
      const inlineSec = part.match(/^\[\[قسم\|([^|\]]+)\|([^\]]+)\]\]$/);
      if (inlineSec) {
        const slug = inlineSec[1].trim();
        const name = inlineSec[2].trim();
        return (
          <Link
            key={`${keyPrefix}-isec-${idx}`}
            href={`/section/${encodeURIComponent(slug)}`}
            prefetch={true}
            onClick={(e) => {
              e.stopPropagation();
              onNavigate?.();
            }}
            className="mx-0.5 inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-0.5 align-baseline text-[12px] font-bold transition-colors hover:border-(--accent) hover:bg-(--accent-soft)"
            style={{
              color: "var(--accent-strong)",
              borderColor: "color-mix(in srgb, var(--accent) 40%, var(--border))",
              background: "var(--surface)",
            }}
          >
            <span className="truncate">قسم «{name}»</span>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
              <path d="M19 12H5" />
              <path d="m11 6-6 6 6 6" />
            </svg>
          </Link>
        );
      }
      const mdMatch = part.match(/^\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)$/);
      if (mdMatch) {
        const [, label, href] = mdMatch;
        return (
          <a
            key={`${keyPrefix}-lnk-${idx}`}
            href={href}
            target={href.startsWith("mailto:") ? undefined : "_blank"}
            rel={href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
            className="mx-0.5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 align-baseline text-[12px] font-bold transition-colors hover:border-(--accent) hover:bg-(--accent-soft)"
            style={{
              color: "var(--accent-strong)",
              borderColor: "var(--border)",
              background: "var(--surface)",
            }}
          >
            <BrandIcon href={href} />
            <span className="break-words">{label}</span>
          </a>
        );
      }
      if (/^(https?:\/\/|mailto:)/.test(part)) {
        const cleanUrl = part.replace(/[.,،؛:!?؟)]+$/, "");
        const trailing = part.slice(cleanUrl.length);
        return (
          <span key={`${keyPrefix}-url-${idx}`}>
            <a
              href={cleanUrl}
              target={cleanUrl.startsWith("mailto:") ? undefined : "_blank"}
              rel={cleanUrl.startsWith("mailto:") ? undefined : "noopener noreferrer"}
              dir="ltr"
              className="mx-0.5 inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-0.5 align-baseline text-[12px] font-semibold transition-colors hover:border-(--accent) hover:bg-(--accent-soft)"
              style={{
                color: "var(--accent-strong)",
                borderColor: "var(--border)",
                background: "var(--surface)",
              }}
            >
              <BrandIcon href={cleanUrl} />
              <span className="truncate">{cleanUrl.replace(/^mailto:/, "")}</span>
            </a>
            {trailing}
          </span>
        );
      }
      return <span key={`${keyPrefix}-txt-${idx}`}>{part}</span>;
    });
  };

  const inline = (s: string, k: string): React.ReactNode[] =>
    s
      .split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g)
      .filter((p) => p !== "")
      .map((p, i) => {
        if (p.startsWith("**") && p.endsWith("**")) {
          return (
            <strong key={`${k}-${i}`} className="font-bold">
              {renderLinksAndText(p.slice(2, -2), `${k}-b-${i}`)}
            </strong>
          );
        }
        if (p.startsWith("*") && p.endsWith("*") && p.length > 2) {
          return (
            <em key={`${k}-${i}`} className="italic">
              {renderLinksAndText(p.slice(1, -1), `${k}-em-${i}`)}
            </em>
          );
        }
        if (p.startsWith("`") && p.endsWith("`") && p.length > 2) {
          return (
            <code
              key={`${k}-${i}`}
              className="rounded-md px-1.5 py-0.5 text-[12px] font-semibold break-words"
              style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
            >
              {p.slice(1, -1)}
            </code>
          );
        }
        return <span key={`${k}-${i}`}>{renderLinksAndText(p, `${k}-r-${i}`)}</span>;
      });

  const flushList = () => {
    if (bullets.length === 0) return;
    const items = bullets.map((b, i) => (
      <li key={i} className="leading-7 break-words [overflow-wrap:anywhere]">{inline(b, `li${nodes.length}-${i}`)}</li>
    ));
    const Tag = ordered ? "ol" : "ul";
    nodes.push(
      <Tag key={`list-${nodes.length}`} className={`space-y-1 ps-5 ${ordered ? "list-decimal" : "list-disc"}`}>
        {items}
      </Tag>,
    );
    bullets = [];
  };

  const flushQuote = () => {
    if (quoteLines.length === 0) return;
    nodes.push(
      <blockquote
        key={`q-${nodes.length}`}
        className="rounded-xl border-r-3 px-3.5 py-2 text-[13px] leading-7 break-words [overflow-wrap:anywhere]"
        style={{
          borderColor: "var(--accent)",
          background: "var(--surface)",
          color: "var(--ink-muted)",
        }}
      >
        {quoteLines.map((ql, i) => (
          <p key={i}>{inline(ql, `q${nodes.length}-${i}`)}</p>
        ))}
      </blockquote>,
    );
    quoteLines = [];
  };

  const flushTable = () => {
    if (tableRows.length === 0) return;
    const header = tableRows[0];
    const body = tableRows.slice(1);
    nodes.push(
      <div key={`tbl-${nodes.length}`} className="overflow-x-auto rounded-xl border" style={{ borderColor: "var(--border)" }}>
        <table className="w-full border-collapse text-right text-xs">
          <thead>
            <tr style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}>
              {header.map((cell, ci) => (
                <th key={ci} className="border-b px-3 py-2 font-bold" style={{ borderColor: "var(--border)" }}>
                  {inline(cell, `th${nodes.length}-${ci}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {body.map((row, ri) => (
              <tr key={ri} style={{ background: ri % 2 === 1 ? "var(--surface)" : "transparent" }}>
                {row.map((cell, ci) => (
                  <td key={ci} className="border-t px-3 py-2 leading-6" style={{ borderColor: "var(--border)" }}>
                    {inline(cell, `td${nodes.length}-${ri}-${ci}`)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>,
    );
    tableRows = [];
  };

  let para: string[] = [];
  const flushPara = () => {
    if (para.length === 0) return;
    const content = para.map((l, i) => (
      <span key={i}>
        {i > 0 && <br />}
        {inline(l, `p${nodes.length}-${i}`)}
      </span>
    ));
    nodes.push(
      <p key={`p-${nodes.length}`} className="leading-7 break-words [overflow-wrap:anywhere]">{content}</p>,
    );
    para = [];
  };

  const flushAll = () => {
    flushList();
    flushQuote();
    flushTable();
    flushPara();
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const articleCard = line.trim().match(/^(?:[-*•]\s+|\d+[.)]\s+)?(?:\*\*)?\[\[مقال\|([^|\]]+)\|([^\]]+)\]\](?:\*\*)?[.,،؛:!?؟]*$/);
    const sectionCard = line.trim().match(/^(?:[-*•]\s+|\d+[.)]\s+)?(?:\*\*)?\[\[قسم\|([^|\]]+)\|([^\]]+)\]\](?:\*\*)?[.,،؛:!?؟]*$/);
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    const quote = line.match(/^>\s?(.*)$/);
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const numItem = line.match(/^\s*\d+[.)]\s+(.*)$/);
    const isTableLine = line.trim().startsWith("|") && line.trim().endsWith("|");

    if (articleCard) {
      flushAll();
      const slug = articleCard[1].trim();
      const title = articleCard[2].trim();
      nodes.push(
        <Link
          key={`art-${nodes.length}`}
          href={`/article/${encodeURIComponent(slug)}`}
          prefetch={true}
          onClick={(e) => {
            e.stopPropagation();
            onNavigate?.();
          }}
          className="group flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 shadow-sm transition-all hover:border-(--accent) hover:bg-(--accent-soft)"
          style={{
            borderColor: "var(--border)",
            background: "var(--surface)",
            color: "var(--ink)",
          }}
        >
          <div className="min-w-0 flex-1">
            <span className="font-ui block text-[10px] font-bold" style={{ color: "var(--accent-strong)" }}>
              مقال مقترح
            </span>
            <span className="font-ui mt-0.5 block truncate text-xs font-bold sm:text-sm" style={{ color: "var(--ink)" }}>
              {title}
            </span>
          </div>
          <span
            className="font-ui inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-transform group-hover:-translate-x-0.5"
            style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
          >
            اقرأ
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M19 12H5" />
              <path d="m11 6-6 6 6 6" />
            </svg>
          </span>
        </Link>,
      );
    } else if (sectionCard) {
      flushAll();
      const slug = sectionCard[1].trim();
      const name = sectionCard[2].trim();
      nodes.push(
        <Link
          key={`sec-${nodes.length}`}
          href={`/section/${encodeURIComponent(slug)}`}
          prefetch={true}
          onClick={(e) => {
            e.stopPropagation();
            onNavigate?.();
          }}
          className="group flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 shadow-sm transition-all hover:border-(--accent) hover:bg-(--accent-soft)"
          style={{
            borderColor: "var(--border)",
            background: "var(--surface)",
            color: "var(--ink)",
          }}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
              style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
              aria-hidden
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="7" height="7" rx="1.5" />
                <rect x="14" y="3" width="7" height="7" rx="1.5" />
                <rect x="3" y="14" width="7" height="7" rx="1.5" />
                <rect x="14" y="14" width="7" height="7" rx="1.5" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <span className="font-ui block text-[10px] font-bold" style={{ color: "var(--accent-strong)" }}>
                قسم في المنصة
              </span>
              <span className="font-ui mt-0.5 block truncate text-xs font-bold sm:text-sm" style={{ color: "var(--ink)" }}>
                {name}
              </span>
            </div>
          </div>
          <span
            className="font-ui inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition-transform group-hover:-translate-x-0.5"
            style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
          >
            تصفّح
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M19 12H5" />
              <path d="m11 6-6 6 6 6" />
            </svg>
          </span>
        </Link>,
      );
    } else if (isTableLine) {
      flushList();
      flushQuote();
      flushPara();
      const cells = line.trim().slice(1, -1).split("|").map((c) => c.trim());
      const isSeparator = cells.every((c) => /^:?-{2,}:?$/.test(c));
      if (!isSeparator) tableRows.push(cells);
    } else if (heading) {
      flushAll();
      nodes.push(
        <p
          key={`h-${nodes.length}`}
          className="mt-1 border-b pb-1 text-[13px] font-bold break-words"
          style={{ borderColor: "var(--border)", color: "var(--accent-strong)" }}
        >
          {inline(heading[2], `h${nodes.length}`)}
        </p>,
      );
    } else if (quote) {
      flushList();
      flushTable();
      flushPara();
      quoteLines.push(quote[1]);
    } else if (bullet || numItem) {
      flushQuote();
      flushTable();
      flushPara();
      const isNum = Boolean(numItem);
      if (bullets.length > 0 && ordered !== isNum) flushList();
      ordered = isNum;
      bullets.push((bullet ?? numItem)![1]);
    } else if (line.trim() === "") {
      flushAll();
    } else {
      flushList();
      flushQuote();
      flushTable();
      para.push(line);
    }
  }
  flushAll();

  return <div className="space-y-2.5 overflow-hidden">{nodes}</div>;
}

const HISTORY_KEY = (articleId: string, userId?: string) =>
  userId ? `kalam_discuss_${userId}_${articleId}` : `kalam_discuss_${articleId}`;

const DRAFT_KEY = (articleId: string, userId?: string) =>
  userId ? `kalam_discuss_draft_${userId}_${articleId}` : `kalam_discuss_draft_${articleId}`;

const LEGACY_KEY = (articleId: string) => `kalam_discuss_${articleId}`;

function parseStoredTurns(raw: string | null): { messages: ChatMessage[]; remaining: number | null } {
  if (!raw) return { messages: [], remaining: null };
  try {
    const parsed = JSON.parse(raw) as { messages?: unknown; remaining?: unknown };
    const msgs = Array.isArray(parsed?.messages)
      ? parsed.messages
          .filter(
            (m): m is { role: "user" | "model"; text: string } =>
              Boolean(m) &&
              typeof m === "object" &&
              ((m as { role?: string }).role === "user" || (m as { role?: string }).role === "model") &&
              typeof (m as { text?: string }).text === "string" &&
              (m as { text: string }).text.trim().length > 0,
          )
          .slice(-40)
      : [];
    const rem = typeof parsed?.remaining === "number" ? parsed.remaining : null;
    return { messages: msgs, remaining: rem };
  } catch {
    return { messages: [], remaining: null };
  }
}

function mergeChatLists(serverMsgs: ChatMessage[], localMsgs: ChatMessage[]): ChatMessage[] {
  if (serverMsgs.length === 0) return localMsgs.slice(-40);
  if (localMsgs.length === 0) return serverMsgs.slice(-40);

  const isPrefix = (shorter: ChatMessage[], longer: ChatMessage[]) =>
    shorter.every((m, idx) => longer[idx]?.role === m.role && longer[idx]?.text === m.text);

  if (serverMsgs.length <= localMsgs.length && isPrefix(serverMsgs, localMsgs)) {
    return localMsgs.slice(-40);
  }
  if (localMsgs.length <= serverMsgs.length && isPrefix(localMsgs, serverMsgs)) {
    return serverMsgs.slice(-40);
  }

  const combined: ChatMessage[] = [...serverMsgs];
  for (const m of localMsgs) {
    const exists = combined.some((x) => x.role === m.role && x.text === m.text);
    if (!exists) combined.push(m);
  }
  return combined.slice(-40);
}

function sameChatLists(a: ChatMessage[], b: ChatMessage[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i].role !== b[i].role || a[i].text !== b[i].text) return false;
  }
  return true;
}

export function DiscussCompanion({
  articleId,
  articleTitle,
  articleShortCode,
  articleSlug,
}: {
  articleId: string;
  articleTitle: string;
  articleShortCode?: string | null;
  articleSlug?: string;
}) {
  const [open, setOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [cfgOpening, setCfgOpening] = useState(
    "أنا هنا لأحاورك حول الأفكار الواردة في هذا المقال ومساعدتك في تحليلها واستخراج أبعادها.",
  );
  const [cfgDisclaimer, setCfgDisclaimer] = useState(
    "المحاور هو نموذج ذكاء اصطناعي تحليلي، وقد تقع منه أخطاء أو تأويلات؛ يُرجى الرجوع لمتن المقال والمصادر الأصلية دائمًا.",
  );
  const [mounted, setMounted] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [limit, setLimit] = useState<number>(6);
  const [unlimited, setUnlimited] = useState(false);
  const [error, setError] = useState("");
  const [exhausted, setExhausted] = useState(false);
  const [impactNote, setImpactNote] = useState("");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [hiddenDefaults, setHiddenDefaults] = useState<number[]>([]);
  const [editing, setEditing] = useState<number | null>(null);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [swipeOffset, setSwipeOffset] = useState<{ idx: number; dx: number } | null>(null);
  const [confirmDeleteIdx, setConfirmDeleteIdx] = useState<number | null>(null);
  const [confirmRetryIdx, setConfirmRetryIdx] = useState<number | null>(null);
  const { data: session, status } = useSession();

  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const openRef = useRef(false);
  const messagesRef = useRef<ChatMessage[]>([]);
  const syncSeqRef = useRef(0);
  const shouldScrollRef = useRef<false | "instant" | "smooth">(false);
  const abortRef = useRef<AbortController | null>(null);
  const editingRef = useRef<number | null>(null);
  const swipeStartRef = useRef<{ idx: number; x: number; y: number; locked: "h" | "v" | null } | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
    setHiddenDefaults([]);
  }, [messages]);

  useEffect(() => {
    editingRef.current = editing;
  }, [editing]);

  useEffect(() => {
    if (confirmRetryIdx === null && confirmDeleteIdx === null) return;
    requestAnimationFrame(() => {
      const box = listRef.current?.querySelector("[data-confirm-box='true']") as HTMLElement | null;
      box?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }, [confirmRetryIdx, confirmDeleteIdx]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [input, open]);

  useEffect(() => {
    if (status === "loading" || editing !== null) return;
    try {
      const saved = localStorage.getItem(DRAFT_KEY(articleId, session?.user?.id));
      if (saved) setInput((prev) => (prev ? prev : saved));
    } catch {}
  }, [articleId, session?.user?.id, status, editing]);

  const saveDraft = useCallback(
    (val: string) => {
      if (editingRef.current !== null) return;
      try {
        const key = DRAFT_KEY(articleId, session?.user?.id);
        if (val.trim()) localStorage.setItem(key, val);
        else localStorage.removeItem(key);
      } catch {}
    },
    [articleId, session?.user?.id],
  );

  const readLocalMessages = useCallback((): { messages: ChatMessage[]; remaining: number | null } => {
    try {
      const uid = session?.user?.id;
      const scoped = parseStoredTurns(localStorage.getItem(HISTORY_KEY(articleId, uid)));
      const legacy = uid ? parseStoredTurns(localStorage.getItem(LEGACY_KEY(articleId))) : { messages: [], remaining: null };
      if (scoped.messages.length >= legacy.messages.length && scoped.messages.length > 0) {
        return scoped;
      }
      if (legacy.messages.length > 0) {
        if (uid) {
          try {
            localStorage.setItem(
              HISTORY_KEY(articleId, uid),
              JSON.stringify({ messages: legacy.messages, remaining: legacy.remaining }),
            );
            localStorage.removeItem(LEGACY_KEY(articleId));
          } catch {}
        }
        return legacy;
      }
      return scoped;
    } catch {
      return { messages: [], remaining: null };
    }
  }, [articleId, session?.user?.id]);

  const restoreSession = useCallback((): ChatMessage[] => {
    const local = readLocalMessages();
    const combined = mergeChatLists(messagesRef.current, local.messages);
    if (!sameChatLists(messagesRef.current, combined)) {
      setMessages(combined);
      messagesRef.current = combined;
    }
    if (local.remaining !== null && remaining === null) {
      setRemaining(local.remaining);
      if (local.remaining <= 0 && !unlimited) {
        setExhausted(true);
      }
    }
    return combined;
  }, [readLocalMessages, remaining, unlimited]);

  const persistSession = useCallback(
    (msgs: ChatMessage[], rem: number | null) => {
      try {
        const clean = msgs.slice(-40);
        const uid = session?.user?.id;
        localStorage.setItem(
          HISTORY_KEY(articleId, uid),
          JSON.stringify({ messages: clean, remaining: rem }),
        );
        if (uid) {
          localStorage.removeItem(LEGACY_KEY(articleId));
        }
      } catch {}
    },
    [articleId, session?.user?.id],
  );

  const pushLocalToServer = useCallback(
    async (localMsgs: ChatMessage[]) => {
      if (localMsgs.length === 0 || status !== "authenticated") return;
      try {
        const res = await fetch("/api/ai/discuss", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            articleId,
            messages: localMsgs.slice(-40),
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          remaining?: number;
          limit?: number;
          unlimited?: boolean;
          messages?: ChatMessage[];
        };
        if (typeof data.limit === "number") setLimit(data.limit);
        if (typeof data.remaining === "number") {
          setRemaining(data.remaining);
          setExhausted(!data.unlimited && data.remaining <= 0);
        }
        if (data.unlimited === true) setUnlimited(true);
        if (Array.isArray(data.messages)) {
          const serverMsgs = data.messages.slice(-40);
          if (!sameChatLists(messagesRef.current, serverMsgs)) {
            setMessages(serverMsgs);
            messagesRef.current = serverMsgs;
          }
          persistSession(serverMsgs, typeof data.remaining === "number" ? data.remaining : remaining);
        }
      } catch {}
    },
    [articleId, persistSession, remaining, status],
  );

  const fetchQuota = useCallback(
    async (localSnapshot?: ChatMessage[]) => {
      const seq = ++syncSeqRef.current;
      try {
        const res = await fetch(
          `/api/ai/discuss?articleId=${encodeURIComponent(articleId)}&fp=${encodeURIComponent(getVisitorFingerprint())}`,
          { cache: "no-store" },
        );
        if (!res.ok || seq !== syncSeqRef.current) return;
        const data = (await res.json()) as {
          remaining: number;
          limit: number;
          used?: number;
          unlimited?: boolean;
          messages?: ChatMessage[];
        };
        if (seq !== syncSeqRef.current) return;
        setRemaining(data.remaining);
        setLimit(data.limit);
        setExhausted(!data.unlimited && data.remaining <= 0);
        setUnlimited(data.unlimited === true || data.remaining > 1_000_000);

        const serverMsgs = Array.isArray(data.messages) ? data.messages.slice(-40) : [];
        const localMsgs = localSnapshot ?? readLocalMessages().messages;

        const hasServerHistory = typeof data.used === "number" && data.used > 0;
        if (status === "authenticated" && (serverMsgs.length > 0 || hasServerHistory)) {
          if (!sameChatLists(messagesRef.current, serverMsgs)) {
            if (openRef.current && messagesRef.current.length === 0) {
              shouldScrollRef.current = "instant";
            }
            setMessages(serverMsgs);
            messagesRef.current = serverMsgs;
          }
          persistSession(serverMsgs, data.remaining);
          return;
        }

        const merged = mergeChatLists(serverMsgs, mergeChatLists(messagesRef.current, localMsgs));
        if (merged.length > 0) {
          if (!sameChatLists(messagesRef.current, merged)) {
            if (openRef.current && messagesRef.current.length === 0) {
              shouldScrollRef.current = "instant";
            }
            setMessages(merged);
            messagesRef.current = merged;
          }
          persistSession(merged, data.remaining);
        }

        if (merged.length > serverMsgs.length && status === "authenticated") {
          void pushLocalToServer(merged);
        }
      } catch {}
    },
    [articleId, persistSession, pushLocalToServer, readLocalMessages, status],
  );

  useEffect(() => {
    if (status !== "authenticated") return;
    const local = restoreSession();
    void fetchQuota(local);
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void fetchQuota();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [status, session?.user?.id, articleId, restoreSession, fetchQuota]);

  const openDrawer = useCallback(() => {
    if (status === "unauthenticated") {
      requestAuth({ kind: "ai-chat" });
      return;
    }
    const local = restoreSession();
    shouldScrollRef.current = "instant";
    setOpen(true);
    openRef.current = true;
    void fetchQuota(local);
  }, [restoreSession, fetchQuota, status]);

  const openDrawerRef = useRef(openDrawer);
  useEffect(() => {
    openDrawerRef.current = openDrawer;
  });
  useEffect(
    () =>
      onAuthIntent((intent) => {
        if (intent.kind === "ai-chat") openDrawerRef.current();
      }),
    [],
  );

  const cancelEdit = useCallback(() => {
    setEditing(null);
    try {
      const saved = localStorage.getItem(DRAFT_KEY(articleId, session?.user?.id));
      setInput(saved ?? "");
    } catch {
      setInput("");
    }
  }, [articleId, session?.user?.id]);

  const closeDrawer = useCallback(() => {
    setOpen(false);
    openRef.current = false;
    setError("");
    setConfirmDeleteIdx(null);
    setConfirmRetryIdx(null);
    setReplyTo(null);
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  useEffect(() => {
    fetch("/api/public-config")
      .then((r) => r.json())
      .then((c: { DISCUSS_OPENING?: string; DISCUSS_DISCLAIMER?: string }) => {
        if (c?.DISCUSS_OPENING) setCfgOpening(c.DISCUSS_OPENING);
        if (c?.DISCUSS_DISCLAIMER) setCfgDisclaimer(c.DISCUSS_DISCLAIMER);
      })
      .catch(() => {});
  }, []);

  /* الفتح الفوري على آخر رسالة دون انزلاق مرئي من أعلى المحادثة */
  useLayoutEffect(() => {
    if (!open || !listRef.current || shouldScrollRef.current !== "instant") return;
    shouldScrollRef.current = false;
    const listEl = listRef.current;
    listEl.scrollTop = listEl.scrollHeight;
    const raf = requestAnimationFrame(() => {
      if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
    });
    return () => cancelAnimationFrame(raf);
  }, [messages, open]);

  /* التمرير السلس للرسائل والردود الجديدة فقط داخل المحادثة المفتوحة */
  useEffect(() => {
    if (!open || !listRef.current || shouldScrollRef.current !== "smooth") return;
    shouldScrollRef.current = false;
    const last = messages[messages.length - 1];
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const listEl = listRef.current;
        if (!listEl) return;
        if (!sending && last?.role === "model") {
          const el = listEl.querySelector(`[data-msg-idx="${messages.length - 1}"]`) as HTMLElement | null;
          if (el && el.offsetHeight > listEl.clientHeight - 48) {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
            return;
          }
        }
        listEl.scrollTo({ top: listEl.scrollHeight, behavior: "smooth" });
      });
    });
  }, [messages, sending, open]);

  useEffect(() => {
    setMounted(true);
    if (!open) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (editingRef.current !== null) {
          cancelEdit();
        } else {
          closeDrawer();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    const t = setTimeout(() => inputRef.current?.focus(), 350);
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [open, closeDrawer, cancelEdit]);

  const plainOf = (t: string) =>
    t
      .replace(/\[\[مقال\|[^|\]]+\|([^\]]+)\]\]/g, "«$1»")
      .replace(/\[\[قسم\|[^|\]]+\|([^\]]+)\]\]/g, "«قسم $1»")
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
      .replace(/^#{1,3}\s+/gm, "")
      .replace(/\*\*([^*]+)\*\*/g, "$1")
      .replace(/^\s*[-*•]\s+/gm, "• ")
      .trim();

  const copyMessage = async (idx: number) => {
    const m = messages[idx];
    if (!m) return;
    try {
      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const shareUrl = origin
        ? articleShortCode
          ? `${origin}/a/${articleShortCode}`
          : articleSlug
            ? `${origin}/article/${encodeURIComponent(articleSlug)}`
            : window.location.href.split("#")[0]
        : "";
      const footer =
        m.role === "model"
          ? `\n\n— من محاورة مقال «${articleTitle}» عبر منصة كلام له لازمة${shareUrl ? `\n${shareUrl}` : ""}`
          : "";
      await navigator.clipboard.writeText(plainOf(m.text) + footer);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx((c) => (c === idx ? null : c)), 1600);
    } catch {}
  };

  const triggerReply = (msg: ChatMessage) => {
    if (sending) return;
    setEditing(null);
    setActiveIdx(null);
    setConfirmDeleteIdx(null);
    setConfirmRetryIdx(null);
    setReplyTo(msg);
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const startEdit = (idx: number) => {
    const m = messages[idx];
    if (!m || sending) return;
    setActiveIdx(null);
    setConfirmDeleteIdx(null);
    setConfirmRetryIdx(null);
    setReplyTo(null);
    setEditing(idx);
    setInput(m.text);
    setError("");
    setTimeout(() => inputRef.current?.focus(), 60);
  };

  const confirmDelete = (idx: number) => {
    if (sending) return;
    syncSeqRef.current += 1;
    const next = messages.slice(0, idx);
    setMessages(next);
    messagesRef.current = next;
    setActiveIdx(null);
    setConfirmDeleteIdx(null);
    setConfirmRetryIdx(null);
    if (editing !== null && editing >= idx) {
      setEditing(null);
      setInput("");
    }
    persistSession(next, remaining);
    if (status === "authenticated") {
      void fetch("/api/ai/discuss", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articleId, messages: next, replace: true }),
      }).catch(() => {});
    }
  };

  const runDiscussTurn = async (
    text: string,
    baseMessages: ChatMessage[],
    editIndex: number | null,
    restoreInputOnFail: boolean,
    abortFallbackMessages?: ChatMessage[],
    replyTarget?: ChatMessage | null,
  ) => {
    syncSeqRef.current += 1;

    setError("");
    setActiveIdx(null);
    setConfirmDeleteIdx(null);
    setConfirmRetryIdx(null);

    const nextMessages: ChatMessage[] = [...baseMessages, { role: "user", text }];
    shouldScrollRef.current = "smooth";
    setMessages(nextMessages);
    messagesRef.current = nextMessages;
    setSending(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/ai/discuss", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          articleId,
          message: text,
          fp: getVisitorFingerprint(),
          replyTo: replyTarget ? { role: replyTarget.role, text: replyTarget.text } : null,
          history: baseMessages.map((m) => ({
            role: m.role === "model" ? "model" : "user",
            text: m.text,
          })),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        remaining?: number;
        unlimited?: boolean;
        error?: string;
        exhausted?: boolean;
        messages?: ChatMessage[];
      };

      if (!res.ok || !data.reply) {
        const rollback = abortFallbackMessages ?? baseMessages;
        if (data.exhausted) {
          setExhausted(true);
          setRemaining(0);
          persistSession(rollback, 0);
          setError("");
        } else {
          setError(data.error || "تعذر إرسال الرسالة — أعد المحاولة");
        }
        setMessages(rollback);
        messagesRef.current = rollback;
        if (restoreInputOnFail) setInput(text);
        if (editIndex !== null) setEditing(editIndex);
        if (replyTarget) setReplyTo(replyTarget);
        return;
      }

      const finalMessages: ChatMessage[] =
        Array.isArray(data.messages) && data.messages.length > 0
          ? data.messages.slice(-40)
          : [...nextMessages, { role: "model", text: data.reply }];
      const rem = typeof data.remaining === "number" ? data.remaining : null;
      shouldScrollRef.current = "smooth";
      setMessages(finalMessages);
      messagesRef.current = finalMessages;
      if (data.unlimited === true || (rem !== null && rem > 1_000_000)) setUnlimited(true);
      if (rem !== null) {
        setRemaining(rem);
        if (rem <= 0 && data.unlimited !== true) setExhausted(true);
      }
      persistSession(finalMessages, rem);

      const userTurns = finalMessages.filter((m) => m.role === "user").length;
      if (session?.user?.id && userTurns === 3) {
        try {
          const ir = await fetch("/api/impact/award", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ actionType: "AI_DISCUSS", articleId, userTurns }),
          });
          const idata = await ir.json().catch(() => null);
          if (idata?.awarded) setImpactNote(`+${idata.points} رصيد أثر لحوارك المثمر`);
        } catch {}
      }
    } catch (err) {
      const rollback = abortFallbackMessages ?? baseMessages;
      if (err instanceof DOMException && err.name === "AbortError") {
        setMessages(rollback);
        messagesRef.current = rollback;
        persistSession(rollback, remaining);
        if (restoreInputOnFail) setInput(text);
        if (editIndex !== null) setEditing(editIndex);
        if (replyTarget) setReplyTo(replyTarget);
        setError("");
        return;
      }
      setError("انقطع الاتصال — أعد المحاولة");
      setMessages(rollback);
      messagesRef.current = rollback;
      if (restoreInputOnFail) setInput(text);
      if (editIndex !== null) setEditing(editIndex);
      if (replyTarget) setReplyTo(replyTarget);
    } finally {
      abortRef.current = null;
      shouldScrollRef.current = "smooth";
      setSending(false);
    }
  };

  const send = async () => {
    const text = input.trim();
    if (!text || sending || (exhausted && !unlimited)) return;
    const editIndex = editing;
    const currentReply = replyTo;
    setInput("");
    if (editIndex === null) saveDraft("");
    setEditing(null);
    setReplyTo(null);
    const baseMessages = editIndex !== null ? messages.slice(0, editIndex) : messages;
    await runDiscussTurn(text, baseMessages, editIndex, true, messages, editIndex === null ? currentReply : null);
  };

  const confirmRetry = async (modelIdx: number) => {
    if (sending || (exhausted && !unlimited)) return;
    const userMsg = messages[modelIdx - 1];
    if (!userMsg || userMsg.role !== "user") return;
    const snapshotBeforeRetry = messages;
    const baseMessages = messages.slice(0, modelIdx - 1);
    await runDiscussTurn(userMsg.text, baseMessages, null, false, snapshotBeforeRetry, null);
  };

  const stopGenerating = () => {
    abortRef.current?.abort();
  };

  const onInputKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
    const isDesktopKeyboard =
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!isDesktopKeyboard) return;
    e.preventDefault();
    if (sending) return;
    void send();
  };

  const arabicNum = (n: number) => new Intl.NumberFormat("ar-EG").format(n);
  const ready = mounted && open;
  const lastUserIdx = messages.map((m) => m.role).lastIndexOf("user");
  const lastModelIdx = messages.map((m) => m.role).lastIndexOf("model");

  return (
    <>
      <div className="page-chrome no-print mt-8 flex justify-center">
        <button
          ref={triggerRef}
          type="button"
          onClick={openDrawer}
          data-tour="discuss-trigger"
          aria-haspopup="dialog"
          aria-expanded={open}
          className="group flex items-center gap-2.5 rounded-full px-6 py-3 text-sm font-bold shadow-soft transition-all hover:scale-105 focus:outline-hidden focus-visible:ring-2"
          style={{
            background: "var(--accent-soft)",
            color: "var(--accent-strong)",
            border: "1px solid var(--accent)",
          }}
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
          ناقش أفكار المقال
        </button>
      </div>

      <div
        className={`fixed inset-0 z-70 ${ready ? "" : "pointer-events-none"}`}
        role="dialog"
        aria-modal="true"
        aria-label={`نقاش فكري حول: ${articleTitle}`}
        aria-hidden={!ready}
      >
        <div
          onClick={closeDrawer}
          className={`absolute inset-0 bg-black/25 backdrop-blur-[1px] transition-opacity duration-300 dark:bg-black/65 ${
            ready ? "opacity-100" : "opacity-0"
          }`}
        />

        <aside
          className={`absolute inset-y-0 left-0 flex w-full flex-col border-r shadow-2xl transition-all duration-300 ease-out ${
            fullscreen ? "max-w-full" : "max-w-md"
          } ${ready ? "translate-x-0" : "-translate-x-full"}`}
          style={{
            background: "var(--surface)",
            color: "var(--ink)",
            borderColor: "var(--border)",
          }}
        >
          <header
            className="border-b px-4 py-2.5"
            style={{ borderColor: "var(--border)", background: "var(--surface)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="font-ui truncate text-sm font-bold leading-6" style={{ color: "var(--ink)" }}>
                  محاورة المقال فكريًا
                </p>
                <p className="truncate text-xs leading-5" style={{ color: "var(--ink-muted)" }} title={articleTitle}>
                  {articleTitle}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {impactNote && (
                  <span
                    className="hidden rounded-full px-2.5 py-1 text-[11px] font-bold sm:inline"
                    style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
                    title="سُجّل في رصيد أثرك الفكري"
                  >
                    ✦ {impactNote}
                  </span>
                )}
                {unlimited || (remaining !== null && remaining > 1_000_000) ? (
                  <span
                    data-tour="discuss-quota"
                    className="flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold"
                    style={{
                      background: "var(--accent-soft)",
                      color: "var(--accent-strong)",
                      borderColor: "color-mix(in srgb, var(--accent) 30%, var(--border))",
                    }}
                    title="وصول سيادي بلا حصة — رتبة مميزة على المنصة"
                  >
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
                      <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
                    </svg>
                    غير محدود
                  </span>
                ) : (
                  remaining !== null && (
                    <span
                      data-tour="discuss-quota"
                      className="whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold tabular-nums"
                      style={{
                        background: "var(--bg-soft)",
                        borderColor: "var(--border)",
                        color: remaining <= 1 ? "var(--danger)" : "var(--ink-muted)",
                      }}
                      title="الرسائل المتبقية في حصة هذا المقال — تتمدد حصتك مع ترقية رتبتك"
                    >
                      {arabicNum(remaining)} / {arabicNum(limit)}
                    </span>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setFullscreen((f) => !f)}
                  aria-label={fullscreen ? "تصغير نافذة النقاش" : "توسيع نافذة النقاش لملء الشاشة"}
                  title={fullscreen ? "الوضع الجانبي" : "ملء الشاشة"}
                  className="hidden h-8 w-8 items-center justify-center rounded-full border transition-colors hover:bg-(--accent-soft) sm:inline-flex"
                  style={{
                    color: fullscreen ? "var(--accent-strong)" : "var(--ink-muted)",
                    background: fullscreen ? "var(--accent-soft)" : "var(--bg-soft)",
                    borderColor: "var(--border)",
                  }}
                >
                  {fullscreen ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <polyline points="4 14 10 14 10 20" />
                      <polyline points="20 10 14 10 14 4" />
                      <line x1="14" y1="10" x2="21" y2="3" />
                      <line x1="3" y1="21" x2="10" y2="14" />
                    </svg>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <polyline points="15 3 21 3 21 9" />
                      <polyline points="9 21 3 21 3 15" />
                      <line x1="21" y1="3" x2="14" y2="10" />
                      <line x1="3" y1="21" x2="10" y2="14" />
                    </svg>
                  )}
                </button>
                <button
                  type="button"
                  onClick={closeDrawer}
                  aria-label="إغلاق النقاش"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors hover:bg-(--accent-soft)"
                  style={{
                    color: "var(--ink-muted)",
                    background: "var(--bg-soft)",
                    borderColor: "var(--border)",
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </header>

          <div ref={listRef} className="flex-1 overflow-y-auto p-3.5 sm:p-4 touch-pan-y" aria-live="polite">
            <div className={`space-y-4 ${fullscreen ? "mx-auto max-w-3xl" : ""}`}>
              <FirstVisitHint
                id="ai-discuss"
                mode="tour"
                active={ready}
                scrollTopOnFinish={false}
                steps={[
                  {
                    selector: "[data-tour='discuss-input']",
                    title: "من هنا تبدأ الحوار",
                    text: "اكتب سؤالك أو فكرتك بالعربية الفصحى أو العامية أو الإنجليزية، وسيرد عليك المحاور من صلب المقال.",
                  },
                  {
                    selector: "[data-tour='discuss-send']",
                    title: "إرسال رسالتك",
                    text: "اضغط هنا لإرسال سؤالك؛ وعلى الهاتف يضيف زر الإدخال في لوحة المفاتيح سطرًا جديدًا دون إرسال.",
                  },
                  {
                    selector: "[data-tour='discuss-quota']",
                    title: "حصتك في النقاش",
                    text: "هنا تتابع عدد الرسائل المتبقية لك في هذا المقال — وتتوسع حصتك كلما ارتفعت رتبتك.",
                  },
                ]}
              />

              <div className="flex justify-start">
                <div
                  className="w-fit max-w-[92%] overflow-hidden whitespace-pre-wrap rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-7 break-words [overflow-wrap:anywhere]"
                  style={{ background: "var(--bg-soft)", color: "var(--ink)", border: "1px solid var(--border)" }}
                >
                  {cfgOpening}
                  <p className="mt-2 text-[11px]" style={{ color: "var(--ink-muted)" }}>
                    اضغط على أي رسالة لعرض خياراتها، أو اسحبها للرد عليها.
                  </p>
                </div>
              </div>

              {messages.length === 0 && (
                <div className="mt-2 space-y-3">
                  <div
                    className="rounded-2xl border border-dashed p-5 text-center text-sm leading-8"
                    style={{ borderColor: "var(--border)", color: "var(--ink-muted)" }}
                  >
                    اسأل عن أي فكرة في المقال — سأحاورك بفكر الكاتب نفسه.
                    <br />
                    النقاش محصور بهذا المقال وحده.
                  </div>
                  {!sending && !(exhausted && !unlimited) && (
                    <div className="flex flex-wrap justify-center gap-2">
                      {STARTER_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => void runDiscussTurn(chip, messages, null, false)}
                          className="rounded-full border px-3 py-1.5 text-xs font-semibold transition-all hover:scale-[1.02] hover:bg-(--accent-soft)"
                          style={{
                            borderColor: "var(--border)",
                            background: "var(--bg-soft)",
                            color: "var(--ink)",
                          }}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {messages.map((m, i) => {
                const isLatest = i === lastUserIdx || i === lastModelIdx;
                const isDefaultVisible = isLatest && !hiddenDefaults.includes(i);
                const showActions = !sending && (activeIdx === i || isDefaultVisible);
                const activeDx = swipeOffset?.idx === i ? swipeOffset.dx : 0;
                return (
                <div
                  key={i}
                  data-msg-idx={i}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  onTouchStart={(e) => {
                    const t = e.touches[0];
                    if (!t) return;
                    swipeStartRef.current = { idx: i, x: t.clientX, y: t.clientY, locked: null };
                  }}
                  onTouchMove={(e) => {
                    const st = swipeStartRef.current;
                    const t = e.touches[0];
                    if (!st || st.idx !== i || !t) return;
                    const dx = t.clientX - st.x;
                    const dy = t.clientY - st.y;
                    if (!st.locked) {
                      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
                        st.locked = "v";
                        return;
                      }
                      if (dx < -10 && Math.abs(dx) > Math.abs(dy)) {
                        st.locked = "h";
                      }
                    }
                    if (st.locked === "h" && dx < 0) {
                      setSwipeOffset({ idx: i, dx: Math.max(-64, dx) });
                    }
                  }}
                  onTouchEnd={() => {
                    const st = swipeStartRef.current;
                    if (st && st.idx === i && swipeOffset?.idx === i && swipeOffset.dx <= -42) {
                      triggerReply(m);
                    }
                    swipeStartRef.current = null;
                    setSwipeOffset(null);
                  }}
                  onTouchCancel={() => {
                    swipeStartRef.current = null;
                    setSwipeOffset(null);
                  }}
                >
                  <div
                    className={`min-w-0 max-w-[92%] flex flex-col transition-transform duration-150 ${m.role === "user" ? "items-end" : "items-start"}`}
                    style={activeDx ? { transform: `translateX(${activeDx}px)` } : undefined}
                  >
                    <div
                      onClick={() => {
                        const selected = typeof window !== "undefined" ? window.getSelection()?.toString().trim() : "";
                        if (selected) return;
                        setConfirmDeleteIdx(null);
                        setConfirmRetryIdx(null);
                        if (isLatest) {
                          setHiddenDefaults((prev) =>
                            prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i],
                          );
                          setActiveIdx(null);
                        } else {
                          setActiveIdx(activeIdx === i ? null : i);
                        }
                      }}
                      className={`w-fit max-w-full cursor-pointer select-text overflow-hidden rounded-2xl px-4 py-3 text-sm leading-7 break-words [overflow-wrap:anywhere] ${
                        m.role === "user" ? "whitespace-pre-wrap rounded-tl-sm font-medium" : "rounded-tr-sm"
                      }`}
                      style={
                        m.role === "user"
                          ? { background: "var(--accent)", color: "var(--on-accent)" }
                          : { background: "var(--bg-soft)", color: "var(--ink)", border: "1px solid var(--border)" }
                      }
                      title="اضغط لإظهار أو إخفاء الإجراءات"
                    >
                      {m.role === "model" ? <MiniMarkdown text={m.text} onNavigate={closeDrawer} /> : m.text}
                    </div>
                    {showActions && (
                      <div
                        className={`mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-bold ${
                          m.role === "user" ? "justify-end" : ""
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => triggerReply(m)}
                          className="flex items-center gap-1 transition-colors hover:opacity-80"
                          style={{ color: "var(--ink-muted)" }}
                        >
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <polyline points="9 17 4 12 9 7" />
                            <path d="M20 18v-2a4 4 0 0 0-4-4H4" />
                          </svg>
                          رد
                        </button>

                        <button
                          type="button"
                          onClick={() => void copyMessage(i)}
                          className="flex items-center gap-1 transition-colors hover:opacity-80"
                          style={{ color: copiedIdx === i ? "var(--accent-strong)" : "var(--ink-muted)" }}
                        >
                          {copiedIdx === i ? (
                            <>
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                <path d="M20 6 9 17l-5-5" />
                              </svg>
                              {m.role === "model" ? "نُسخ الرد" : "نُسخت"}
                            </>
                          ) : (
                            <>
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                <rect x="9" y="9" width="13" height="13" rx="2" />
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                              </svg>
                              {m.role === "model" ? "نسخ الرد" : "نسخ"}
                            </>
                          )}
                        </button>

                        {m.role === "model" && i > 0 && messages[i - 1]?.role === "user" && !(exhausted && !unlimited) && (
                          <button
                            type="button"
                            onClick={() => setConfirmRetryIdx(confirmRetryIdx === i ? null : i)}
                            className="flex items-center gap-1 transition-colors hover:opacity-80"
                            style={{ color: confirmRetryIdx === i ? "var(--warning)" : "var(--ink-muted)" }}
                            title="إعادة توليد هذا الرد — تُحسب من رصيدك كرسالة جديدة"
                          >
                            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                              <path d="M3 3v5h5" />
                            </svg>
                            إعادة المحاولة
                          </button>
                        )}

                        {m.role === "user" && (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(i)}
                              className="flex items-center gap-1 transition-colors hover:opacity-80"
                              style={{ color: "var(--ink-muted)" }}
                              title="عدّل رسالتك — يُقصّ الحوار بعد هذه الرسالة وتُحسب من رصيدك كرسالة جديدة"
                            >
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                              </svg>
                              تعديل
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteIdx(confirmDeleteIdx === i ? null : i)}
                              className="flex items-center gap-1 transition-colors hover:opacity-80"
                              style={{ color: confirmDeleteIdx === i ? "var(--danger)" : "var(--ink-muted)" }}
                              title="حذف هذه الرسالة وما بعدها من الحوار"
                            >
                              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                <path d="M3 6h18" />
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                                <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                              </svg>
                              حذف
                            </button>
                          </>
                        )}
                      </div>
                    )}

                    {confirmRetryIdx === i && !sending && (
                      <div
                        data-confirm-box="true"
                        className="mt-2 rounded-xl border px-3 py-2 text-[11px] font-semibold"
                        style={{
                          borderColor: "color-mix(in srgb, var(--warning) 40%, transparent)",
                          background: "color-mix(in srgb, var(--warning) 10%, transparent)",
                          color: "var(--warning)",
                        }}
                      >
                        <p>إعادة المحاولة تحذف هذا الرد وما بعده وتُحسب من رصيدك كرسالة جديدة</p>
                        <div className="mt-1.5 flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => void confirmRetry(i)}
                            className="font-bold underline underline-offset-2"
                          >
                            متابعة
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmRetryIdx(null)}
                            className="opacity-80 hover:opacity-100"
                          >
                            إلغاء
                          </button>
                        </div>
                      </div>
                    )}

                    {confirmDeleteIdx === i && !sending && (
                      <div
                        data-confirm-box="true"
                        className="mt-2 rounded-xl border px-3 py-2 text-[11px] font-semibold"
                        style={{
                          borderColor: "color-mix(in srgb, var(--danger) 40%, transparent)",
                          background: "color-mix(in srgb, var(--danger) 10%, transparent)",
                          color: "var(--danger)",
                        }}
                      >
                        <p>سيتم حذف هذه الرسالة وما بعدها من الحوار — الرصيد المخصوم لا يُسترد</p>
                        <div className="mt-1.5 flex items-center justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteIdx(null)}
                            style={{ color: "var(--ink-muted)" }}
                          >
                            إلغاء
                          </button>
                          <button
                            type="button"
                            onClick={() => confirmDelete(i)}
                            className="font-bold underline underline-offset-2"
                          >
                            تأكيد الحذف
                          </button>
                        </div>
                      </div>
                    )}

                    {editing === i && (
                      <p className="mt-1 text-[10px] font-semibold leading-4" style={{ color: "var(--warning)" }}>
                        وضع التعديل — أرسل النص الجديد وسيُحذف ما بعد هذه الرسالة
                      </p>
                    )}
                  </div>
                </div>
                );
              })}

              {sending && (
                <div className="flex justify-start">
                  <div
                    className="flex items-center gap-1.5 rounded-2xl rounded-tr-sm px-4 py-3.5"
                    style={{ background: "var(--bg-soft)", border: "1px solid var(--border)" }}
                    aria-label="المحاور يفكر"
                  >
                    <span className="kalam-dot" />
                    <span className="kalam-dot kalam-dot-mid" />
                    <span className="kalam-dot kalam-dot-end" />
                  </div>
                </div>
              )}

              {exhausted && !unlimited && (
                <p
                  className="rounded-2xl border border-dashed p-4 text-center text-xs leading-7"
                  style={{ borderColor: "var(--border)", color: "var(--ink-muted)" }}
                >
                  لقد استوفيت الحد المخصص لنقاش هذا المقال ({arabicNum(limit - Math.max(remaining ?? 0, 0))}/{arabicNum(limit)}).
                  <br />
                  تفضل بزيارة مقال آخر لفتح نقاش جديد — شكرًا لحوارك الراقي.
                </p>
              )}

              {error && (
                <p className="text-center text-xs font-semibold" style={{ color: "var(--danger)" }} role="alert">
                  {error}
                </p>
              )}
            </div>
          </div>

          <div
            className="border-t p-3"
            style={{ borderColor: "var(--border)", background: "var(--surface)" }}
          >
            <div className={fullscreen ? "mx-auto max-w-3xl" : ""}>
              {editing !== null && (
                <div
                  className="mb-2 flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold"
                  style={{
                    borderColor: "color-mix(in srgb, var(--warning) 40%, transparent)",
                    background: "color-mix(in srgb, var(--warning) 10%, transparent)",
                    color: "var(--warning)",
                  }}
                >
                  <span>أنت تعدّل رسالة سابقة — إرسالها يحذف ما بعدها وتُحسب من رصيدك كرسالة جديدة</span>
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="shrink-0 font-bold underline underline-offset-2"
                  >
                    إلغاء
                  </button>
                </div>
              )}
              {replyTo && editing === null && (
                <div
                  className="mb-2 flex items-center justify-between gap-2 rounded-xl border-r-3 px-3 py-2 text-[11px]"
                  style={{
                    borderColor: "var(--accent)",
                    background: "var(--bg-soft)",
                    color: "var(--ink-muted)",
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-bold" style={{ color: "var(--accent-strong)" }}>
                      {replyTo.role === "model" ? "الرد على المحاور" : "الرد على رسالتك"}
                    </span>
                    <p className="truncate">{plainOf(replyTo.text)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    aria-label="إلغاء الرد"
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-(--accent-soft)"
                  >
                    ×
                  </button>
                </div>
              )}
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  data-tour="discuss-input"
                  value={input}
                  onChange={(e) => {
                    const val = e.target.value;
                    setInput(val);
                    saveDraft(val);
                    setError("");
                  }}
                  onKeyDown={onInputKey}
                  enterKeyHint="enter"
                  rows={1}
                  disabled={exhausted && !unlimited}
                  maxLength={1200}
                  placeholder={
                    exhausted && !unlimited
                      ? "انتهت حصة النقاش لهذا المقال"
                      : editing !== null
                        ? "عدّل رسالتك ثم أرسل.."
                        : "اسأل أو ناقش بهدوء واحترام.."
                  }
                  className="max-h-28 min-h-[44px] flex-1 resize-none overflow-y-auto rounded-xl border px-3 py-2.5 text-sm leading-6 outline-hidden transition-colors placeholder:opacity-65 focus:border-(--accent) disabled:opacity-50"
                  style={{
                    borderColor: "var(--border)",
                    background: "var(--bg-soft)",
                    color: "var(--ink)",
                  }}
                />
                {sending ? (
                  <button
                    type="button"
                    onClick={stopGenerating}
                    aria-label="إيقاف التوليد"
                    title="إيقاف توليد الرد"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border shadow-soft transition-all hover:scale-105"
                    style={{
                      background: "var(--bg-soft)",
                      color: "var(--ink)",
                      borderColor: "var(--border)",
                    }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                      <rect x="6" y="6" width="12" height="12" rx="2" />
                    </svg>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-tour="discuss-send"
                    onClick={() => void send()}
                    disabled={(exhausted && !unlimited) || !input.trim()}
                    aria-label="إرسال الرسالة"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full shadow-soft transition-all hover:scale-105 disabled:opacity-40 disabled:hover:scale-100"
                    style={{ background: "var(--accent)", color: "var(--on-accent)" }}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="-scale-x-100">
                      <path d="m22 2-7 20-4-9-9-4Z" />
                    </svg>
                  </button>
                )}
              </div>
              <p className="select-none py-1.5 text-center text-xs" style={{ color: "var(--ink-muted)" }}>
                {cfgDisclaimer}
              </p>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
