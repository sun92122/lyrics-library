import type { SongData, SongWithId } from "@/content.config";
import { EX_FLOWS, FLOW_EX_BASE } from "@/constants/flow";
import { getLanguageCode } from "@/constants/languages";
import { isBlankLyricsLine } from "@/utils/propresenterFormatter";

export const CUSTOM_SONG_ID_PREFIX = "custom:";

export function isCustomSongId(id: string): boolean {
  return id.startsWith(CUSTOM_SONG_ID_PREFIX);
}

export function stripCustomSongIdPrefix(id: string): string {
  return isCustomSongId(id) ? id.slice(CUSTOM_SONG_ID_PREFIX.length) : id;
}

export function songNameNormalize(name: string | null | undefined): string {
  if (!name) return "";
  return name
    .replaceAll(/[\s,\-\[\]\(\)’‘`‛ʼʻʽ＇'\/\\]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

export function toCustomSongId(rawId: string): string {
  const normalized = songNameNormalize(stripCustomSongIdPrefix(rawId));
  return `${CUSTOM_SONG_ID_PREFIX}${normalized || "song"}`;
}

export function normalizeSectionLines(lines: { a: string; b?: string }[]): {
  a: string;
  b?: string;
}[] {
  const normalized: { a: string; b?: string }[] = [];
  for (const line of lines) {
    if (isBlankLyricsLine(line)) {
      if (
        normalized.length > 0 &&
        !isBlankLyricsLine(normalized[normalized.length - 1])
      ) {
        normalized.push({ a: "" });
      }
      continue;
    }
    normalized.push(line);
  }
  while (
    normalized.length > 0 &&
    isBlankLyricsLine(normalized[normalized.length - 1])
  ) {
    normalized.pop();
  }
  return normalized;
}

export type ValidationResult =
  | { success: true; data: SongData }
  | { success: false; error: string };

export function validateSongData(raw: unknown): ValidationResult {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { success: false, error: "檔案內容必須為 JSON 物件" };
  }

  const obj = raw as Record<string, any>;

  if (!obj.meta || typeof obj.meta !== "object" || Array.isArray(obj.meta)) {
    return { success: false, error: "缺少歌曲中繼資料 (meta)" };
  }

  let titleObj = obj.meta.title;
  if (typeof titleObj === "string") {
    titleObj = { a: titleObj, b: "" };
  }

  if (
    !titleObj ||
    typeof titleObj !== "object" ||
    Array.isArray(titleObj) ||
    !titleObj.a ||
    typeof titleObj.a !== "string" ||
    !titleObj.a.trim()
  ) {
    return { success: false, error: "缺少歌曲主要名稱 (meta.title.a)" };
  }

  if (!obj.sections || !Array.isArray(obj.sections)) {
    return { success: false, error: "缺少段落列表 (sections)" };
  }

  if (obj.sections.length === 0) {
    return { success: false, error: "段落列表 (sections) 不能為空" };
  }

  for (let sIdx = 0; sIdx < obj.sections.length; sIdx++) {
    const sec = obj.sections[sIdx];
    if (!sec || typeof sec !== "object" || Array.isArray(sec)) {
      return { success: false, error: `第 ${sIdx + 1} 個段落格式無效` };
    }
    if (!sec.name || typeof sec.name !== "string" || !sec.name.trim()) {
      return {
        success: false,
        error: `第 ${sIdx + 1} 個段落缺少段落名稱 (name)`,
      };
    }
    if (!Array.isArray(sec.lines)) {
      return {
        success: false,
        error: `段落「${sec.name}」缺少歌詞行列表 (lines)`,
      };
    }
    for (let lIdx = 0; lIdx < sec.lines.length; lIdx++) {
      const line = sec.lines[lIdx];
      if (
        !line ||
        typeof line !== "object" ||
        Array.isArray(line) ||
        typeof line.a !== "string"
      ) {
        return {
          success: false,
          error: `段落「${sec.name}」第 ${lIdx + 1} 行缺少主要歌詞 (a)`,
        };
      }
    }
  }

  const normalizedData: SongData = {
    meta: {
      languages: {
        a:
          typeof obj.meta.languages?.a === "string" &&
          obj.meta.languages.a.trim()
            ? getLanguageCode(obj.meta.languages.a.trim()) || "zh"
            : "zh",
        b:
          typeof obj.meta.languages?.b === "string"
            ? getLanguageCode(obj.meta.languages.b.trim())
            : "",
      },
      title: {
        a: titleObj.a.trim(),
        b: typeof titleObj.b === "string" ? titleObj.b.trim() : "",
      },
      author: typeof obj.meta.author === "string" ? obj.meta.author : "",
      originalKey:
        typeof obj.meta.originalKey === "string" ? obj.meta.originalKey : "",
      bpm: typeof obj.meta.bpm === "number" ? obj.meta.bpm : undefined,
      ccli:
        obj.meta.ccli !== undefined && obj.meta.ccli !== null
          ? String(obj.meta.ccli)
          : "",
      note: typeof obj.meta.note === "string" ? obj.meta.note : "",
      tags: Array.isArray(obj.meta.tags)
        ? obj.meta.tags
            .filter((t: any) => typeof t === "string" && t.trim())
            .map((t: string) => t.trim())
        : [],
      assets: Array.isArray(obj.meta.assets)
        ? obj.meta.assets
            .filter((a: any) => a && typeof a === "object")
            .map((asset: any) => ({
              type: [
                "pdf",
                "video",
                "audio",
                "slide",
                "youtube",
                "other",
              ].includes(asset.type)
                ? asset.type
                : "other",
              name: typeof asset.name === "string" ? asset.name : "",
              url: typeof asset.url === "string" ? asset.url : "",
              ...(typeof asset.size === "string" ? { size: asset.size } : {}),
            }))
        : [],
      arrangement: Array.isArray(obj.meta.arrangement)
        ? (() => {
            const arr = obj.meta.arrangement.filter(
              (n: any) => typeof n === "number",
            );
            const secLen = Array.isArray(obj.sections)
              ? obj.sections.length
              : 0;
            const isOldFormat = arr.some(
              (v: number) => v === 0 || (v > secLen && v < 1000),
            );
            if (isOldFormat) {
              return arr.map((v: number) => {
                if (v >= 0 && v < secLen) return v + 1;
                if (v >= secLen && v < secLen + EX_FLOWS.length)
                  return FLOW_EX_BASE + (v - secLen);
                return v;
              });
            }
            return arr;
          })()
        : [],
    },
    sections: obj.sections.map((sec: any) => ({
      name: sec.name.trim(),
      lines: normalizeSectionLines(
        sec.lines.map((line: any) => ({
          a: line.a,
          ...(typeof line.b === "string" ? { b: line.b } : {}),
        })),
      ),
    })),
  };

  return { success: true, data: normalizedData };
}

/**
 * Strips empty optional fields from a SongData object to keep encoded playlist URLs
 * and downloaded JSON files compact while strictly preserving the SongData schema.
 */
export function compactSongData(song: SongData): SongData {
  const langA = song.meta.languages?.a?.trim() || "zh";
  const langB = song.meta.languages?.b?.trim() || "";
  const titleA = song.meta.title.a.trim();
  const titleB = song.meta.title.b?.trim() || "";
  const note = song.meta.note?.trim() || "";
  const originalKey = song.meta.originalKey?.trim() || "";
  const bpm =
    typeof song.meta.bpm === "number" && Number.isFinite(song.meta.bpm)
      ? song.meta.bpm
      : undefined;
  const author = song.meta.author?.trim() || "";
  const ccli = song.meta.ccli?.trim() || "";
  const tags = Array.isArray(song.meta.tags)
    ? song.meta.tags.map((t) => t.trim()).filter(Boolean)
    : [];
  const assets = Array.isArray(song.meta.assets)
    ? song.meta.assets
        .filter((asset) => asset && asset.name?.trim() && asset.url?.trim())
        .map((asset) => ({
          type: asset.type,
          name: asset.name.trim(),
          url: asset.url.trim(),
          ...(asset.size?.trim() ? { size: asset.size.trim() } : {}),
        }))
    : [];
  const arrangement = Array.isArray(song.meta.arrangement)
    ? song.meta.arrangement.filter((n) => typeof n === "number")
    : [];

  return {
    meta: {
      languages: {
        a: langA,
        ...(langB ? { b: langB } : {}),
      },
      title: {
        a: titleA,
        ...(titleB ? { b: titleB } : {}),
      },
      ...(note ? { note } : {}),
      ...(originalKey ? { originalKey } : {}),
      ...(bpm !== undefined ? { bpm } : {}),
      ...(author ? { author } : {}),
      ...(ccli ? { ccli } : {}),
      tags,
      ...(assets.length > 0 ? { assets } : {}),
      ...(arrangement.length > 0 ? { arrangement } : {}),
    },
    sections: song.sections.map((sec) => ({
      name: sec.name.trim(),
      lines: sec.lines.map((line) => ({
        a: line.a,
        ...(typeof line.b === "string" && line.b !== "" ? { b: line.b } : {}),
      })),
    })),
  };
}

/**
 * Downloads a SongWithId as a clean SongData JSON file (without internal `id` or `custom:` prefix).
 */
export function downloadSongJson(song: SongWithId): void {
  const cleanData = compactSongData(song);
  const jsonStr = JSON.stringify(cleanData, null, 2);
  const baseName =
    stripCustomSongIdPrefix(song.id) ||
    songNameNormalize(song.meta.title.b) ||
    songNameNormalize(song.meta.title.a) ||
    "custom-song";
  const safeName = baseName.replace(/[\\/:*?"<>|]/g, "_").trim() || "custom-song";

  const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${safeName}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
