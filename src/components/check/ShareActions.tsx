"use client";

import { useState } from "react";
import { FigmaIcon } from "@/components/ui/FigmaIcon";
import type { Outcome } from "@/lib/domain/outcome";

/* Figma: Share result dialog (66:1728) · the three action tiles. */

export interface ShareCard {
  outcome: Outcome;
  label: string;
  headline: string;
  productName: string;
  batchCode?: string;
  date: string;
}

/** Status colours come from the design tokens; the hex values are fallbacks. */
const TOKENS: Record<Outcome, { fg: [string, string]; bg: [string, string] }> = {
  verified: { fg: ["--color-verified", "#1e6b3f"], bg: ["--color-verified-bg", "#e3f2df"] },
  suspicious: { fg: ["--color-suspicious", "#8a5a12"], bg: ["--color-suspicious-bg", "#fbf1e1"] },
  unverified: { fg: ["--color-unverified", "#4f5752"], bg: ["--color-unverified-bg", "#eef0ee"] },
  inconclusive: { fg: ["--color-inconclusive", "#2c5a85"], bg: ["--color-inconclusive-bg", "#e8eff6"] },
  confirmed_counterfeit: { fg: ["--color-danger-fg", "#a93636"], bg: ["--color-danger-bg", "#fbeaea"] },
};

function token([name, fallback]: [string, string]) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws a 1080×1080 summary card. No photos and nothing about the shopper. */
function drawCard(card: ShareCard) {
  const size = 1080;
  const pad = 88;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const font = getComputedStyle(document.body).fontFamily || "sans-serif";
  const fg = token(TOKENS[card.outcome].fg);

  ctx.fillStyle = token(TOKENS[card.outcome].bg);
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = "#0f2e22";
  ctx.font = `600 44px ${font}`;
  ctx.fillText("TrueCheck", pad, pad + 40);

  ctx.font = `600 40px ${font}`;
  const pillW = ctx.measureText(card.label).width + 64;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(pad, 260, pillW, 76, 38);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.fillText(card.label, pad + 32, 312);

  ctx.fillStyle = "#102119";
  ctx.font = `500 72px ${font}`;
  let y = 440;
  for (const l of wrap(ctx, card.headline, size - pad * 2)) {
    ctx.fillText(l, pad, y);
    y += 84;
  }

  ctx.fillStyle = "#4c5b52";
  ctx.font = `400 40px ${font}`;
  y += 24;
  for (const l of wrap(ctx, card.productName, size - pad * 2)) {
    ctx.fillText(l, pad, y);
    y += 52;
  }
  if (card.batchCode) ctx.fillText(`Batch ${card.batchCode}`, pad, y);

  ctx.font = `400 32px ${font}`;
  ctx.fillText(`Checked ${card.date} on TrueCheck`, pad, size - pad - 52);
  ctx.fillText("A photo check, not proof.", pad, size - pad);
  return canvas;
}

export function ShareActions({ url, text, card }: { url: string; text: string; card: ShareCard }) {
  const [status, setStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied");
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  function saveImage() {
    const canvas = drawCard(card);
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `truecheck-${card.label.toLowerCase().replace(/\s+/g, "-")}.png`;
    a.click();
    setStatus("Image saved");
  }

  const tile =
    "flex flex-1 flex-col items-center gap-2 rounded-[18px] bg-bg-subtle px-2 py-4 text-sm leading-5 font-semibold text-text-primary transition hover:bg-brand-tint";

  return (
    <div>
      <div className="flex gap-2.5">
        <button type="button" onClick={copy} className={tile}>
          <FigmaIcon name="external-link-22" size={22} />
          {status === "Link copied" ? "Copied" : "Copy link"}
        </button>
        <a href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`} target="_blank" rel="noopener noreferrer" className={tile}>
          <FigmaIcon name="message-22" size={22} />
          WhatsApp
        </a>
        <button type="button" onClick={saveImage} className={tile}>
          <FigmaIcon name="download-22" size={22} />
          Save image
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
