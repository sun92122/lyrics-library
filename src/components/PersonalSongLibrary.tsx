import React, { useState, useMemo, useRef, useEffect } from "react";
import type { SongWithId } from "@/content.config";
import {
  downloadSongJson,
  stripCustomSongIdPrefix,
  validateSongData,
} from "@/utils/songValidator";
import { deriveCustomSongId } from "@/utils/personalSongs";
import type { PlaylistItem } from "@/utils/playlistEncoder";
import {
  FolderPlus,
  Upload,
  Search,
  Plus,
  Check,
  Download,
  Trash2,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  X,
} from "lucide-react";

export interface PersonalSongLibraryProps {
  songs: SongWithId[];
  playlistItems: PlaylistItem[];
  storageError?: string | null;
  onDismissStorageError?: () => void;
  onImportSongs: (
    imported: SongWithId[],
  ) => { addedCount: number; updatedCount: number; ok: boolean; error?: string };
  onAddSong: (song: SongWithId) => void;
  onDeleteSong: (songId: string) => void;
  onPreviewSong: (song: SongWithId) => void;
}

interface FeedbackState {
  type: "success" | "error";
  message: string;
}

export const PersonalSongLibrary: React.FC<PersonalSongLibraryProps> = ({
  songs,
  playlistItems,
  storageError,
  onDismissStorageError,
  onImportSongs,
  onAddSong,
  onDeleteSong,
  onPreviewSong,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const dragCounterRef = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (feedback?.type !== "success") return;
    const timer = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const filteredSongs = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return songs;
    const normQ = q.replace(/[祢妳]/g, "你").replace(/[祂牠]/g, "他");
    return songs.filter((song) => {
      const displayId = stripCustomSongIdPrefix(song.id).toLowerCase();
      const titleA = song.meta.title.a.toLowerCase();
      const normTitleA = titleA.replace(/[祢妳]/g, "你").replace(/[祂牠]/g, "他");
      return (
        displayId.includes(q) ||
        song.id.toLowerCase().includes(q) ||
        titleA.includes(q) ||
        normTitleA.includes(normQ) ||
        (song.meta.title.b && song.meta.title.b.toLowerCase().includes(q)) ||
        (song.meta.author && song.meta.author.toLowerCase().includes(q))
      );
    });
  }, [songs, searchQuery]);

  const processFiles = async (files: File[]) => {
    if (files.length === 0) return;

    const validSongs: SongWithId[] = [];
    const errors: string[] = [];

    for (const file of files) {
      try {
        const text = await file.text();
        let parsed: unknown;
        try {
          parsed = JSON.parse(text);
        } catch {
          errors.push(`「${file.name}」無法解析為 JSON 格式`);
          continue;
        }

        const validation = validateSongData(parsed);
        if (!validation.success) {
          errors.push(`「${file.name}」：${validation.error}`);
          continue;
        }

        const id = deriveCustomSongId(validation.data, file.name);
        validSongs.push({ id, ...validation.data });
      } catch (err) {
        errors.push(
          `「${file.name}」讀取失敗：${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    if (validSongs.length > 0) {
      const result = onImportSongs(validSongs);
      if (!result.ok) {
        setFeedback({
          type: "error",
          message: result.error || "儲存至個人曲目庫失敗。",
        });
        return;
      }

      const parts: string[] = [];
      if (result.addedCount > 0) parts.push(`新增 ${result.addedCount} 首`);
      if (result.updatedCount > 0) parts.push(`更新 ${result.updatedCount} 首`);
      const summary = parts.length > 0 ? parts.join("、") : `已處理 ${validSongs.length} 首`;

      if (errors.length > 0) {
        setFeedback({
          type: "error",
          message: `已${summary}曲目，但部分檔案匯入失敗：${errors.join("；")}`,
        });
      } else {
        setFeedback({
          type: "success",
          message: `已成功${summary}至個人曲目庫（儲存於此瀏覽器）`,
        });
      }
    } else if (errors.length > 0) {
      setFeedback({
        type: "error",
        message: `匯入失敗：${errors.join("；")}`,
      });
    }
  };

  const isFileDrag = (e: React.DragEvent) => {
    return Array.from(e.dataTransfer.types).includes("Files");
  };

  const handleDragEnter = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    dragCounterRef.current = 0;
    setIsDragging(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    void processFiles(droppedFiles);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    void processFiles(selectedFiles);
  };

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`bg-white p-6 rounded-3xl border shadow-sm space-y-4 transition-all ${
        isDragging
          ? "border-amber-400 ring-2 ring-amber-400/30 bg-amber-50/30"
          : "border-slate-200/80"
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <FolderPlus className="w-5 h-5 text-amber-600" />
          <span>個人曲目庫 ({songs.length})</span>
        </h2>

        <a
          href="/tools/song-builder"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
        >
          <span>建立歌曲 JSON</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Dropzone */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`flex flex-col items-center justify-center gap-1.5 px-4 py-4 rounded-2xl border-2 border-dashed cursor-pointer transition-all text-center ${
          isDragging
            ? "border-amber-500 bg-amber-50 text-amber-900"
            : "border-slate-200 hover:border-amber-300 bg-slate-50/70 hover:bg-amber-50/40 text-slate-600"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          multiple
          onChange={handleFileInputChange}
          className="hidden"
        />
        <Upload
          className={`w-5 h-5 ${isDragging ? "text-amber-600" : "text-slate-400"}`}
        />
        <p className="text-xs font-semibold">
          {isDragging ? "放開以匯入歌曲 JSON" : "拖入歌曲 JSON 檔案至此，或點選上傳"}
        </p>
        <p className="text-[11px] text-slate-400">
          存放於瀏覽器 Local Storage，僅在此裝置保存（可匯入多檔；同名檔案將覆蓋更新）
        </p>
      </div>

      {/* Storage Error Banner */}
      {storageError && (
        <div className="flex items-start gap-2 p-2.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          <span className="flex-1 leading-relaxed">{storageError}</span>
          {onDismissStorageError && (
            <button
              type="button"
              onClick={onDismissStorageError}
              className="p-0.5 text-rose-400 hover:text-rose-700 rounded"
              aria-label="關閉錯誤訊息"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Import Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-start gap-2 p-2.5 rounded-xl border text-xs ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          )}
          <span className="flex-1 leading-relaxed">{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-0.5 opacity-60 hover:opacity-100 rounded"
            aria-label="關閉提示"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search bar (when more than 5 personal songs) */}
      {songs.length > 5 && (
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜尋個人曲目歌名、ID 或作者..."
            className="w-full pl-10 pr-4 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          />
        </div>
      )}

      {/* Song list */}
      {songs.length === 0 ? (
        <p className="text-center text-xs text-slate-400 py-2">
          尚未匯入任何個人曲目
        </p>
      ) : filteredSongs.length === 0 ? (
        <p className="text-center text-xs text-slate-400 py-4">
          找不到符合「{searchQuery}」的個人曲目
        </p>
      ) : (
        <div
          className="space-y-2 max-h-80 overflow-y-auto pr-1"
          style={{
            scrollbarWidth: "thin",
            scrollbarColor: "rgba(148,163,184,0.5) transparent",
          }}
        >
          {filteredSongs.map((song) => {
            const isAdded = playlistItems.some((it) => !it.t && it.id === song.id);
            const displayId = stripCustomSongIdPrefix(song.id);

            return (
              <div
                key={song.id}
                className="flex items-center justify-between gap-2 p-3 rounded-2xl border border-slate-200 hover:border-amber-300 hover:bg-amber-50/20 transition-all group"
              >
                <div
                  className="space-y-0.5 cursor-pointer min-w-0 flex-1"
                  onClick={() => onPreviewSong(song)}
                  title="點擊預覽歌詞"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="font-semibold text-sm text-slate-900 truncate">
                      {song.meta.title.a}
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200/80 text-[10px] font-semibold shrink-0">
                      自訂
                    </span>
                  </div>
                  <div className="flex flex-col items-baseline">
                    {song.meta.title.b && (
                      <div className="text-[11px] text-slate-400 truncate max-w-full">
                        {song.meta.title.b}
                      </div>
                    )}
                    {song.meta.author && (
                      <div className="text-[11px] text-slate-400 line-clamp-2 whitespace-pre-line">
                        {song.meta.author}
                      </div>
                    )}
                    <div className="text-[10px] text-slate-300 font-mono truncate max-w-full">
                      {displayId}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => downloadSongJson(song)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                    title="下載 JSON"
                    aria-label={`下載 ${song.meta.title.a} JSON`}
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSong(song.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="從個人曲目庫刪除"
                    aria-label={`刪除 ${song.meta.title.a}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  {isAdded ? (
                    <button
                      type="button"
                      onClick={() => onAddSong(song)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white text-xs font-semibold transition-all active:scale-95 shadow-sm group/add ml-0.5"
                    >
                      <Check className="group-hover/add:hidden w-3.5 h-3.5" />
                      <span className="group-hover/add:hidden w-9">已加入</span>
                      <Plus className="hidden group-hover/add:block w-3.5 h-3.5" />
                      <span className="hidden group-hover/add:block w-9">再加</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onAddSong(song)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-600 text-amber-800 hover:text-white text-xs font-semibold transition-all active:scale-95 shadow-sm ml-0.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span className="w-9">加入</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
