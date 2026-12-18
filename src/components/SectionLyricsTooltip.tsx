import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";

export interface SectionTooltipState {
  title: string;
  lyrics: string;
  x: number;
  y: number;
  placement: "top" | "bottom";
}

export function getSectionLyricsText(
  section?: {
    name: string;
    lines: { a: string; b?: string }[];
  },
  inverted = false,
): string {
  if (!section) return "";
  return section.lines
    .filter((line) => line.a.trim() !== "" || Boolean(line.b?.trim()))
    .map((line) => (inverted ? line.b?.trim() || line.a : line.a))
    .filter((text) => text.trim() !== "")
    .join("\n");
}

export function useSectionLyricsTooltip() {
  const [tooltip, setTooltip] = useState<SectionTooltipState | null>(null);

  const showTooltip = (
    e: React.MouseEvent<HTMLElement>,
    title: string,
    lyrics: string,
    source: "preset" | "flow" = "flow",
  ) => {
    if (!lyrics) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const presetsEl =
      e.currentTarget.closest("[data-section-presets]") ??
      e.currentTarget
        .closest("[data-flow-builder]")
        ?.querySelector("[data-section-presets]");
    const presetsRect = presetsEl?.getBoundingClientRect();

    const centerX = rect.left + rect.width / 2;
    const clampedX =
      window.innerWidth > 320
        ? Math.min(Math.max(centerX, 160), window.innerWidth - 160)
        : centerX;

    let placement: "top" | "bottom";
    let y: number;

    if (source === "preset") {
      const anchorRect = presetsRect ?? rect;
      if (anchorRect.top > 220) {
        placement = "top";
        y = anchorRect.top - 8;
      } else {
        placement = "bottom";
        y = anchorRect.bottom + 8;
      }
    } else {
      if (window.innerHeight - rect.bottom >= 180) {
        placement = "bottom";
        y = rect.bottom + 8;
      } else {
        placement = "top";
        const topBoundary = presetsRect
          ? Math.min(rect.top, presetsRect.top)
          : rect.top;
        y = topBoundary - 8;
      }
    }

    setTooltip({
      title,
      lyrics,
      x: clampedX,
      y,
      placement,
    });
  };

  const hideTooltip = () => {
    setTooltip(null);
  };

  useEffect(() => {
    if (!tooltip) return;
    const handleScroll = () => setTooltip(null);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [tooltip]);

  return { tooltip, showTooltip, hideTooltip };
}

export const SectionLyricsTooltip: React.FC<{
  tooltip: SectionTooltipState | null;
}> = ({ tooltip }) => {
  if (!tooltip || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="tooltip"
      style={{
        left: tooltip.x,
        top: tooltip.y,
        transform:
          tooltip.placement === "top"
            ? "translate(-50%, -100%)"
            : "translate(-50%, 0)",
      }}
      className="fixed !m-0 z-50 pointer-events-none max-w-xs sm:max-w-sm max-h-56 overflow-hidden rounded-xl bg-slate-900/95 text-white shadow-xl border border-slate-700/80 px-3 py-2 text-xs space-y-1"
    >
      <div className="font-bold text-amber-300">{tooltip.title}</div>
      <div className="whitespace-pre-line leading-relaxed text-slate-100">
        {tooltip.lyrics}
      </div>
    </div>,
    document.body,
  );
};
