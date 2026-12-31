import type { SongData, SongWithId } from "@/content.config";
import {
  songNameNormalize,
  toCustomSongId,
  validateSongData,
} from "@/utils/songValidator";

export const PERSONAL_SONGS_STORAGE_KEY = "personalSongLibrary";

/**
 * Derives a normalized `custom:<id>` identifier for an imported song JSON.
 */
export function deriveCustomSongId(song: SongData, fileName?: string): string {
  const fromFile = fileName
    ? songNameNormalize(fileName.replace(/\.[^/.]+$/, ""))
    : "";
  if (fromFile) {
    return toCustomSongId(fromFile);
  }

  const fromTitleB = songNameNormalize(song.meta.title.b);
  if (fromTitleB) {
    return toCustomSongId(fromTitleB);
  }

  const fromTitleA = songNameNormalize(song.meta.title.a);
  if (fromTitleA) {
    return toCustomSongId(fromTitleA);
  }

  return toCustomSongId(`song-${Date.now()}`);
}

/**
 * Loads and validates personal custom songs from browser localStorage (SSR-safe).
 */
export function loadPersonalSongs(): SongWithId[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(PERSONAL_SONGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const seenIds = new Set<string>();
    const songs: SongWithId[] = [];

    for (const entry of parsed) {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
      const candidate = entry as Record<string, unknown>;
      const validation = validateSongData(candidate);
      if (!validation.success) continue;

      const rawId =
        typeof candidate.id === "string" && candidate.id.trim()
          ? candidate.id.trim()
          : "";
      const id = rawId
        ? toCustomSongId(rawId)
        : deriveCustomSongId(validation.data);

      if (seenIds.has(id)) continue;
      seenIds.add(id);

      songs.push({
        id,
        ...validation.data,
      });
    }

    return songs;
  } catch (err) {
    console.error("Failed to load personal songs from localStorage:", err);
    return [];
  }
}

/**
 * Saves personal custom songs to browser localStorage (SSR-safe).
 */
export function savePersonalSongs(songs: SongWithId[]): {
  ok: boolean;
  error?: string;
} {
  if (typeof window === "undefined") {
    return { ok: false, error: "無法在非瀏覽器環境儲存個人曲目庫。" };
  }
  try {
    window.localStorage.setItem(
      PERSONAL_SONGS_STORAGE_KEY,
      JSON.stringify(songs),
    );
    return { ok: true };
  } catch (err) {
    const isQuotaError =
      err instanceof DOMException &&
      (err.name === "QuotaExceededError" ||
        err.name === "NS_ERROR_DOM_QUOTA_REACHED");
    if (isQuotaError) {
      return {
        ok: false,
        error: "瀏覽器儲存空間已滿，無法儲存更多自訂曲目。請先刪除部分曲目後再試。",
      };
    }
    console.error("Failed to save personal songs to localStorage:", err);
    return {
      ok: false,
      error: "儲存個人曲目庫時發生錯誤，請確認瀏覽器是否允許使用 Local Storage。",
    };
  }
}
