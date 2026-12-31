import LZString from "lz-string";
import type { SongWithId } from "@/content.config";
import {
  getFlowTagByIndex,
  getFlowName,
  formatFlowTagName,
} from "@/constants/flow";
import { getLanguageName } from "@/constants/languages";
import {
  isCustomSongId,
  validateSongData,
} from "@/utils/songValidator";

export interface PlaylistItem {
  id: string; // 歌曲 ID
  t?: "H" | "D" | "S" | null; // H: header, D: description, S: separator, null: normal song
  k?: string; // 自訂使用調性 (例: "A")
  bpm?: string; // 自訂 BPM (例: "72"，空字串表示留空)
  flow?: number[]; // 段落自訂排程 (1~n: sections[0~n-1]，負數代表雙語反轉，1001~1005: EX_FLOWS, 2000+: customFlow)
  note?: string; // 敬拜備註 (例: "開頭鋼琴引導由弱漸強")
  customFlow?: string[]; // 額外自訂段落排程 (例: ["V1", "C", "V2", "C", "Tag"])
}

export interface PlaylistPayload {
  t?: string; // 活動/聚會名稱 (例: "2026-08-30 主日敬拜")
  d?: string; // 日期 (例: "2026-08-30")
  s: PlaylistItem[];
  yt?: boolean; // 是否啟用 YouTube 播放列表 (預設開啟: undefined / true，false 為關閉)
  ytUrl?: string; // 自訂 YouTube 播放列表連結 (留空時自動彙整每首歌第一個 YouTube 連結)
  cs?: SongWithId[]; // 可選的自訂歌曲陣列 (僅在歌單有使用自訂曲目時包含)
}

/**
 * Encodes a playlist payload into an LZ-String compressed URI component.
 */
export function encodePlaylist(payload: PlaylistPayload): string {
  const json = JSON.stringify(payload);
  return LZString.compressToEncodedURIComponent(json);
}

/**
 * Decodes an LZ-String encoded component back into a PlaylistPayload.
 */
export function decodePlaylist(encoded: string): PlaylistPayload | null {
  if (!encoded) return null;
  try {
    let normalized = encoded;
    try {
      normalized = decodeURIComponent(encoded);
    } catch {
      normalized = encoded;
    }
    normalized = normalized.replace(/ /g, "+");
    const decompressed = LZString.decompressFromEncodedURIComponent(normalized);
    if (!decompressed) return null;
    const parsed = JSON.parse(decompressed);
    if (parsed && Array.isArray(parsed.s)) {
      const result: PlaylistPayload = {
        ...parsed,
      };
      if (typeof parsed.yt !== "boolean") {
        delete result.yt;
      }
      if (typeof parsed.ytUrl !== "string") {
        delete result.ytUrl;
      }
      if (Array.isArray(parsed.cs)) {
        const seenIds = new Set<string>();
        const validatedCustomSongs: SongWithId[] = [];
        for (const entry of parsed.cs) {
          if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
            continue;
          }
          const rawId =
            typeof (entry as Record<string, unknown>).id === "string"
              ? ((entry as Record<string, unknown>).id as string).trim()
              : "";
          if (!rawId || seenIds.has(rawId)) continue;
          const validation = validateSongData(entry);
          if (!validation.success) continue;
          seenIds.add(rawId);
          validatedCustomSongs.push({
            id: rawId,
            ...validation.data,
          });
        }
        if (validatedCustomSongs.length > 0) {
          result.cs = validatedCustomSongs;
        } else {
          delete result.cs;
        }
      } else {
        delete result.cs;
      }
      return result;
    }
    return null;
  } catch (err) {
    console.error("Failed to decode playlist:", err);
    return null;
  }
}

/**
 * Builds unified lookup maps for official library songs and playlist custom songs.
 */
export function buildPlaylistSongMaps(
  availableSongs: SongWithId[],
  customSongs?: SongWithId[],
): {
  officialMap: Map<string, SongWithId>;
  customMap: Map<string, SongWithId>;
  mergedMap: Map<string, SongWithId>;
  isCustomSong: (id: string) => boolean;
} {
  const officialMap = new Map(availableSongs.map((s) => [s.id, s]));
  const customMap = new Map<string, SongWithId>();

  if (Array.isArray(customSongs)) {
    for (const song of customSongs) {
      if (song?.id) {
        customMap.set(song.id, song);
      }
    }
  }

  const mergedMap = new Map<string, SongWithId>(officialMap);
  for (const [id, song] of customMap.entries()) {
    if (isCustomSongId(id) || !officialMap.has(id)) {
      mergedMap.set(id, song);
    }
  }

  const isCustomSong = (id: string): boolean => {
    return isCustomSongId(id) || (!officialMap.has(id) && customMap.has(id));
  };

  return { officialMap, customMap, mergedMap, isCustomSong };
}

/**
 * Formats a playlist into a clean messaging outline (e.g. for LINE, Telegram, Discord).
 */
export function formatPlaylistOutline(
  payload: PlaylistPayload,
  songMap: Map<
    string,
    {
      titleA: string;
      titleB?: string;
      originalKey?: string;
      sections?: { name: string }[];
      languages?: { a: string; b?: string };
    }
  >,
): string {
  const lines: string[] = [];
  lines.push(`🎵 ${payload.t || "主日敬拜"}`);
  if (payload.d) {
    lines.push(`📅 ${payload.d}`);
  }
  lines.push("────────────────────────");

  payload.s.forEach((item, index) => {
    if (item.t === "H") {
      lines.push(`\n\n# ${item.note || ""}`);
      return;
    } else if (item.t === "D") {
      lines.push(`> ${item.note?.split("\n").join("\n> ") || ""}`);
      return;
    } else if (item.t === "S") {
      lines.push("\n────────────");
      return;
    }

    const song = songMap.get(item.id);
    const title = song ? song.titleA : item.id;
    const secondaryLanguage = getLanguageName(song?.languages?.b?.trim()) || "";
    const keyInfo = item.k && item.k !== "-" ? `[調性: ${item.k}]` : "";
    const bpmVal = item.bpm !== undefined ? item.bpm.trim() : "";
    const bpmInfo = bpmVal ? `[BPM: ${bpmVal}]` : "";
    const metaStr = [keyInfo, bpmInfo].filter(Boolean).join(" ");

    lines.push(metaStr ? `- ${title} ${metaStr}` : `- ${title}`);

    if (item.flow && item.flow.length > 0) {
      const flowStr = item.flow
        .map((tagId) => {
          const rawTag = getFlowTagByIndex(
            tagId,
            song?.sections,
            item.customFlow,
          );
          return rawTag !== "?"
            ? formatFlowTagName(tagId, rawTag, secondaryLanguage)
            : tagId;
        })
        .join(" ➔ ");
      lines.push(`   > 流程：${flowStr}`);
    }

    if (item.note) {
      lines.push(`   > 備註：${item.note}`);
    }
  });

  return lines.join("\n").trim();
}
