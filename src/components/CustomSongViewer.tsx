import React, { useState, useEffect } from "react";
import type { SongWithId } from "@/content.config";
import { decodePlaylist, type PlaylistItem } from "@/utils/playlistEncoder";
import { downloadSongJson } from "@/utils/songValidator";
import { LyricsViewer } from "@/components/LyricsViewer";
import { SongAsset } from "@/components/SongAsset";
import {
  currentSong,
  flow,
  proPresenterExportModalOpen,
} from "@/stores/settings";
import {
  ArrowLeft,
  AlertCircle,
  Download,
  Music,
  Metronome,
  User,
  Tag,
} from "lucide-react";

interface ResolvedCustomSong {
  song: SongWithId;
  item: PlaylistItem;
  encodedPlaylist: string;
}

export const CustomSongViewer: React.FC = () => {
  const [resolved, setResolved] = useState<ResolvedCustomSong | null>(null);
  const [encodedPlaylist, setEncodedPlaylist] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [currentKey, setCurrentKey] = useState<string | undefined>(undefined);

  useEffect(() => {
    const parseHash = () => {
      if (typeof window === "undefined") return;
      const rawHash = window.location.hash.startsWith("#")
        ? window.location.hash.slice(1)
        : window.location.hash;

      if (!rawHash) {
        setResolved(null);
        setEncodedPlaylist("");
        setErrorMessage("網址中未包含歌單與自訂歌曲資料。");
        setLoading(false);
        return;
      }

      // Parse hash manually without URLSearchParams so `+` inside LZString `data` is not converted to spaces
      const hashFields: Record<string, string> = {};
      for (const segment of rawHash.split("&")) {
        const eqIdx = segment.indexOf("=");
        if (eqIdx === -1) continue;
        const key = segment.slice(0, eqIdx);
        const value = segment.slice(eqIdx + 1);
        hashFields[key] = value;
      }

      const rawData = hashFields.data || "";
      let data = rawData;
      try {
        data = decodeURIComponent(rawData);
      } catch {
        data = rawData;
      }
      data = data.replace(/ /g, "+");

      const itemParam = hashFields.item ?? null;
      const itemIndex =
        itemParam !== null ? Number.parseInt(itemParam, 10) : Number.NaN;

      setEncodedPlaylist(data);

      if (!data) {
        setResolved(null);
        setErrorMessage("網址中缺少歌單編碼資料（data）。");
        setLoading(false);
        return;
      }

      const payload = decodePlaylist(data);
      if (!payload || !Array.isArray(payload.s)) {
        setResolved(null);
        setErrorMessage("無法解析歌單資料，請確認分享連結是否完整。");
        setLoading(false);
        return;
      }

      if (
        !Number.isInteger(itemIndex) ||
        itemIndex < 0 ||
        itemIndex >= payload.s.length
      ) {
        setResolved(null);
        setErrorMessage("找不到指定的歌單曲目索引。");
        setLoading(false);
        return;
      }

      const playlistItem = payload.s[itemIndex];
      if (!playlistItem || playlistItem.t) {
        setResolved(null);
        setErrorMessage("指定的歌單項目不是歌曲。");
        setLoading(false);
        return;
      }

      const customSongs = Array.isArray(payload.cs) ? payload.cs : [];
      const foundSong = customSongs.find((cs) => cs.id === playlistItem.id);
      if (!foundSong) {
        setResolved(null);
        setErrorMessage("歌單連結中未包含此自訂歌曲的內容資料。");
        setLoading(false);
        return;
      }

      const originalKey = foundSong.meta.originalKey?.trim() || undefined;
      const itemKey = playlistItem.k?.trim();
      const initialKey =
        itemKey && itemKey !== "-" ? itemKey : originalKey || undefined;
      const itemFlow =
        playlistItem.flow && playlistItem.flow.length > 0
          ? playlistItem.flow
          : undefined;

      setResolved({
        song: foundSong,
        item: playlistItem,
        encodedPlaylist: data,
      });
      setCurrentKey(initialKey);
      setErrorMessage(null);
      setLoading(false);

      // Sync global stores for LyricsModal ProPresenter preview & export
      currentSong.set(foundSong);
      flow.set(itemFlow);

      document.title = `${foundSong.meta.title.a} (自訂曲目) - Lyrics Library`;
    };

    parseHash();
    window.addEventListener("hashchange", parseHash);
    return () => {
      window.removeEventListener("hashchange", parseHash);
      proPresenterExportModalOpen.set(false);
    };
  }, []);

  const backHref = encodedPlaylist
    ? `/playlist#data=${encodedPlaylist}`
    : "/";
  const backLabel = encodedPlaylist ? "返回歌單" : "返回首頁";

  if (loading) {
    return (
      <div className="p-12 text-center text-slate-400">載入自訂歌曲中...</div>
    );
  }

  if (!resolved) {
    return (
      <div className="space-y-6">
        <div>
          <a
            href={backHref}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{backLabel}</span>
          </a>
        </div>

        <div className="p-10 sm:p-14 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-5 max-w-2xl mx-auto">
          <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 mx-auto flex items-center justify-center">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-slate-900">
              無法載入自訂歌曲
            </h1>
            <p className="text-sm text-slate-500">
              {errorMessage || "找不到此自訂歌曲資料。"}
            </p>
          </div>
          <div className="pt-2">
            <a
              href={backHref}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-all active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{backLabel}</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  const { song, item } = resolved;
  const originalKey = song.meta.originalKey?.trim() || undefined;
  const displayBpm =
    item.bpm !== undefined && item.bpm.trim() !== ""
      ? item.bpm.trim()
      : song.meta.bpm !== undefined
        ? String(song.meta.bpm)
        : "";
  const currentFlow =
    item.flow && item.flow.length > 0 ? item.flow : undefined;
  const customFlow =
    item.customFlow && item.customFlow.length > 0 ? item.customFlow : undefined;

  return (
    <div className="space-y-8">
      {/* Navigation Back */}
      <div>
        <a
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{backLabel}</span>
        </a>
      </div>

      {/* Notice Banner: Not stored in Lyrics Library */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200/90 text-amber-900 shadow-sm">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5 text-sm">
            <div className="font-bold">
              此歌曲未存於 Lyrics Library
            </div>
            <p className="text-xs text-amber-800/90 leading-relaxed">
              這是由使用者自行新增的自訂曲目，僅隨目前歌單連結暫時載入檢視，不會出現在官方曲庫總覽中。若需要長期使用，可下載其 JSON 檔案並匯入個人曲目庫。
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => downloadSongJson(song)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-amber-100/80 text-amber-900 border border-amber-300 text-xs font-semibold shadow-sm transition-all active:scale-95 shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>下載歌曲 JSON</span>
        </button>
      </div>

      {/* Song Header & Metadata */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {song.meta.title.a}
            </h1>
            {song.meta.title.b && (
              <span className="text-xl sm:text-2xl font-medium text-slate-400">
                {song.meta.title.b}
              </span>
            )}
          </div>

          {song.meta.author && (
            <div className="flex items-center gap-1.5 text-sm text-slate-600">
              <User className="w-4 h-4 text-slate-400" />
              <span className="whitespace-pre-line break-words overflow-hidden text-ellipsis">
                {song.meta.author}
              </span>
            </div>
          )}
        </div>

        {/* Quick Info Meta Chips */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-sm">
          {originalKey && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200/60 font-medium">
              <Music className="w-3.5 h-3.5 text-amber-600" />
              <span>
                原調：<strong className="font-mono">{originalKey}</strong>
              </span>
            </div>
          )}

          {displayBpm && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 font-medium">
              <Metronome className="w-3.5 h-3.5 text-slate-500" />
              <span>
                <strong className="font-mono">{displayBpm}</strong> BPM
              </span>
            </div>
          )}

          {song.meta.ccli && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 font-medium">
              CCLI #
              <strong className="font-mono">{song.meta.ccli}</strong>
            </div>
          )}

          {song.meta.tags && song.meta.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {song.meta.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-medium"
                >
                  <Tag className="w-3 h-3" />
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Core Interactive Lyrics & Key Controller */}
      <LyricsViewer
        song={song}
        originalKey={originalKey}
        currentKey={currentKey}
        onKeyChange={setCurrentKey}
        currentFlow={currentFlow}
        customFlow={customFlow}
      />

      {/* Downloadable Assets & Resources */}
      {song.meta.assets && song.meta.assets.length > 0 && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Download className="w-5 h-5 text-indigo-600" />
            <h2 className="text-xl font-bold text-slate-900">附加資源</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {song.meta.assets.map((asset, idx) => (
              <SongAsset key={`${asset.name}-${idx}`} asset={asset} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
