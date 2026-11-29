import React, { useState, useMemo, useRef } from "react";
import MiniSearch from "minisearch";
import * as ContextMenu from "@radix-ui/react-context-menu";
import {
  extractSortedTags,
  type SearchDoc,
  type TagCount,
} from "@/utils/searchIndex";
import type { SongData } from "@/content.config";
import { getLanguageCode, getLanguageName } from "@/constants/languages";
import {
  currentSong,
  flow,
  proPresenterExportModalOpen,
} from "@/stores/settings";
import {
  Search,
  X,
  Music,
  ArrowRight,
  Sparkles,
  Filter,
  Download,
  SlidersHorizontal,
  Copy,
  Link2,
  ExternalLink,
  Check,
  AlertCircle,
} from "lucide-react";

export interface SearchPanelProps {
  /** Pre-sorted initial search documents generated during SSR. */
  initialDocs: SearchDoc[];
  /** Pre-sorted initial tag counts generated during SSR. */
  initialTags?: TagCount[];
}

const normalizeTerm = (term: string) => {
  return term.replace(/[祢妳]/g, "你").replace(/[祂牠]/g, "他");
};

const formatLanguageBadge = (languages?: { a: string; b?: string }) => {
  if (!languages?.a) return "";
  const primary = getLanguageCode(languages.a).toUpperCase();
  const secondary = languages.b?.trim()
    ? getLanguageCode(languages.b).toUpperCase()
    : "";
  return secondary ? `${primary} / ${secondary}` : primary;
};

const formatLanguageTooltip = (languages?: { a: string; b?: string }) => {
  if (!languages?.a) return "";
  const primary = getLanguageName(languages.a);
  const secondary = languages.b?.trim() ? getLanguageName(languages.b) : "";
  return secondary ? `${primary} / ${secondary}` : primary;
};

const triggerFileDownload = (blobPart: BlobPart, filename: string) => {
  const blob = new Blob([blobPart], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

export const SearchPanel: React.FC<SearchPanelProps> = ({
  initialDocs,
  initialTags,
}) => {
  const [query, setQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [bilingualMode, setBilingualMode] = useState(0); // 0: All, 1: A and B, -1: A only
  const [toast, setToast] = useState<{
    message: string;
    isError?: boolean;
  } | null>(null);
  const songCacheRef = useRef<Map<string, SongData>>(new Map());
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const docs = initialDocs;

  const showToast = (message: string, isError = false) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast({ message, isError });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  const fetchSongData = async (songId: string): Promise<SongData> => {
    const cached = songCacheRef.current.get(songId);
    if (cached) return cached;

    const response = await fetch(`/songs/${encodeURIComponent(songId)}.json`);
    if (!response.ok) {
      throw new Error(`無法載入歌曲資料 (${response.status})`);
    }
    const data = (await response.json()) as SongData;
    songCacheRef.current.set(songId, data);
    return data;
  };

  const handleQuickProDownload = async (
    song: SearchDoc,
    includeLanguage2: boolean,
  ) => {
    try {
      const [songData, { getProFormat, getProFile }] = await Promise.all([
        fetchSongData(song.id),
        import("@/utils/propresenterFormatter"),
      ]);
      const proFormat = getProFormat(songData, { includeLanguage2 });
      const proFile = getProFile(proFormat);
      const hasSecondary = Boolean(song.lyricsB);
      const suffix = !includeLanguage2 && hasSecondary ? " (單語)" : "";
      const filename = `${songData.meta.title.a}${suffix}.pro`;
      triggerFileDownload(proFile, filename);
      showToast(`已下載 ${filename}`);
    } catch (err: unknown) {
      console.error(err);
      const message =
        err instanceof Error ? err.message : "下載失敗，請稍後再試。";
      showToast(message, true);
    }
  };

  const handleOpenAdvancedExport = async (song: SearchDoc) => {
    try {
      const songData = await fetchSongData(song.id);
      flow.set(undefined);
      currentSong.set(songData);
      proPresenterExportModalOpen.set(true);
    } catch (err: unknown) {
      console.error(err);
      const message =
        err instanceof Error ? err.message : "無法開啟匯出視窗，請稍後再試。";
      showToast(message, true);
    }
  };

  const handleCopyLyrics = async (song: SearchDoc) => {
    try {
      const songData = await fetchSongData(song.id);
      const text = songData.sections
        .map((sec) => {
          const lines = sec.lines
            .filter((line) => line.a.trim() !== "" || Boolean(line.b?.trim()))
            .map((line) => (line.b ? `${line.a}\n${line.b}` : line.a))
            .join("\n");
          return `[${sec.name}]\n${lines}`;
        })
        .join("\n\n");
      await navigator.clipboard.writeText(text);
      showToast(`已複製「${song.titleA}」歌詞`);
    } catch (err: unknown) {
      console.error(err);
      showToast("複製歌詞失敗，請確認瀏覽器剪貼簿權限。", true);
    }
  };

  const handleCopyLink = async (song: SearchDoc) => {
    try {
      const url = `${window.location.origin}/songs/${song.id}`;
      await navigator.clipboard.writeText(url);
      showToast(`已複製「${song.titleA}」連結`);
    } catch (err: unknown) {
      console.error(err);
      showToast("複製連結失敗，請確認瀏覽器剪貼簿權限。", true);
    }
  };

  // Use pre-sorted SSR tags when provided, with deterministic fallback
  const allTags = useMemo(() => {
    return initialTags ?? extractSortedTags(docs);
  }, [docs, initialTags]);

  // Initialize MiniSearch instance with CJK-friendly tokenizer
  const miniSearch = useMemo(() => {
    const segmenter = new Intl.Segmenter("zh", { granularity: "word" });
    const ms = new MiniSearch<SearchDoc>({
      fields: ["titleA", "titleB", "lyricsA", "lyricsB", "author", "tags"],
      storeFields: [
        "id",
        "titleA",
        "titleB",
        "originalKey",
        "bpm",
        "tags",
        "author",
      ],
      tokenize: (text: string) => {
        return Array.from(segmenter.segment(text.toLowerCase()))
          .filter((seg) => seg.isWordLike)
          .map((seg) => seg.segment);
      },
      processTerm: (term: string) => {
        return normalizeTerm(term);
      },
      searchOptions: {
        prefix: true,
        fuzzy: 0.2,
        boost: {
          titleA: 5,
          titleB: 3,
          tags: 2,
          author: 2,
          lyricsA: 1,
          lyricsB: 1,
        },
      },
    });

    ms.addAll(docs);
    return ms;
  }, [docs]);

  // Filter & search results computation (preserve pre-sorted order when query is empty)
  const filteredResults = useMemo(() => {
    let resultList: SearchDoc[] = docs;

    const trimmedQuery = query.trim();
    if (trimmedQuery) {
      const searchHits = miniSearch.search(trimmedQuery);
      const docMap = new Map(docs.map((d) => [d.id, d]));
      resultList = searchHits
        .map((h) => docMap.get(h.id))
        .filter((d): d is SearchDoc => d !== undefined);
    }

    if (selectedTag) {
      resultList = resultList.filter((doc) => doc.tags.includes(selectedTag));
    }

    if (bilingualMode === 1) {
      resultList = resultList.filter((doc) => doc.lyricsA && doc.lyricsB);
    } else if (bilingualMode === -1) {
      resultList = resultList.filter((doc) => !doc.lyricsB);
    }

    return resultList;
  }, [query, selectedTag, docs, miniSearch, bilingualMode]);

  const clearFilters = () => {
    setQuery("");
    setSelectedTag(null);
    setBilingualMode(0);
  };

  return (
    <div className="space-y-6">
      {/* Search Input Bar */}
      <div className="relative">
        <div className="relative flex items-center">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋歌名、歌詞關鍵字、作者或分類（例：恩典、Amazing、John Newton）..."
            className="w-full pl-12 pr-12 py-3.5 bg-white rounded-2xl border border-slate-200/90 shadow-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-all text-base"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Tag Filtering Chips */}
      {allTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mr-1">
            <Filter className="w-3.5 h-3.5" />
            <span>標籤分類:</span>
          </div>

          <button
            type="button"
            onClick={() => setSelectedTag(null)}
            className={`px-3 py-1 rounded-xl text-xs font-medium transition-all ${
              selectedTag === null
                ? "bg-indigo-600 text-white shadow-sm font-semibold"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            全部 ({docs.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setBilingualMode((prev) =>
                prev === 0 ? 1 : prev === 1 ? -1 : 0,
              );
            }}
            className={`px-3 py-1 rounded-xl text-xs font-medium transition-all ${
              bilingualMode === 1
                ? "bg-indigo-600 text-white shadow-sm font-semibold"
                : bilingualMode === -1
                  ? "bg-red-600 text-white shadow-sm font-semibold"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            雙語歌詞
          </button>

          {allTags.map(([tag, count]) => {
            const isSelected = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(isSelected ? null : tag)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-medium transition-all ${
                  isSelected
                    ? "bg-indigo-600 text-white shadow-sm font-semibold"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
                }`}
              >
                <span>{tag}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isSelected
                      ? "bg-indigo-700 text-indigo-100"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          {(query || selectedTag || bilingualMode !== 0) && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs text-indigo-600 hover:text-indigo-800 ml-2 font-medium underline"
            >
              清除過濾條件
            </button>
          )}
        </div>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-2">
          <Music className="w-5 h-5 text-indigo-600" />
          <h2 className="text-xl font-bold text-slate-900">
            {query || selectedTag || bilingualMode !== 0
              ? `搜尋結果 (${filteredResults.length})`
              : `詩歌庫總覽 (${filteredResults.length})`}
          </h2>
        </div>
      </div>

      {/* Results Cards Grid */}
      {filteredResults.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredResults.map((song) => {
            const hasBilingual = Boolean(song.lyricsB);
            const langBadge = formatLanguageBadge(song.languages);
            const langTooltip = formatLanguageTooltip(song.languages);

            return (
              <ContextMenu.Root key={song.id} modal={false}>
                <ContextMenu.Trigger asChild>
                  <a
                    href={`/songs/${song.id}`}
                    className="group p-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div>
                        <div className="font-bold text-lg text-slate-900 group-hover:text-indigo-600 transition-colors">
                          {song.titleA}
                        </div>
                        {song.titleB && (
                          <div className="text-sm text-slate-400 font-normal">
                            {song.titleB}
                          </div>
                        )}
                      </div>

                      {song.author && (
                        <div className="text-xs text-slate-500 truncate line-clamp-2 whitespace-pre-line">
                          {song.author}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {song.tags.map((tag) => (
                          <span
                            key={tag}
                            className={`px-2 py-0.5 rounded-md text-xs font-medium ${
                              selectedTag === tag
                                ? "bg-indigo-100 text-indigo-800 font-semibold"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-4 mt-3 border-t border-slate-100 text-xs text-slate-500">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {song.bpm && (
                          <span className="font-mono bg-slate-100 px-2 py-0.5 rounded">
                            {song.bpm} BPM
                          </span>
                        )}
                        {song.originalKey && (
                          <span className="font-mono bg-slate-100 px-2 py-0.5 rounded">
                            {song.originalKey} key
                          </span>
                        )}
                        {langBadge && (
                          <span
                            title={langTooltip}
                            className="font-mono bg-slate-100 px-2 py-0.5 rounded"
                          >
                            {langBadge}
                          </span>
                        )}
                      </div>
                      <span className="shrink-0 flex items-center gap-1 font-medium text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                        查看 <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </a>
                </ContextMenu.Trigger>
                <ContextMenu.Portal>
                  <ContextMenu.Content
                    onCloseAutoFocus={(e) => e.preventDefault()}
                    className="bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 min-w-[220px] px-1.5 z-50"
                  >
                    <ContextMenu.Item
                      disabled={!hasBilingual}
                      onSelect={() => handleQuickProDownload(song, true)}
                      className="flex items-center gap-2 px-2.5 py-1.5 text-sm text-slate-700 rounded-lg cursor-pointer select-none outline-none data-[highlighted]:bg-indigo-50 data-[highlighted]:text-indigo-700 data-[disabled]:opacity-40 data-[disabled]:pointer-events-none"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>
                        下載雙語 ProPresenter (.pro)
                        {!hasBilingual && (
                          <span className="text-xs text-slate-400 ml-1">
                            (無雙語)
                          </span>
                        )}
                      </span>
                    </ContextMenu.Item>
                    <ContextMenu.Item
                      onSelect={() => handleQuickProDownload(song, false)}
                      className="flex items-center gap-2 px-2.5 py-1.5 text-sm text-slate-700 rounded-lg cursor-pointer select-none outline-none data-[highlighted]:bg-indigo-50 data-[highlighted]:text-indigo-700"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>下載單語 ProPresenter (.pro)</span>
                    </ContextMenu.Item>
                    <ContextMenu.Item
                      onSelect={() => handleOpenAdvancedExport(song)}
                      className="flex items-center gap-2 px-2.5 py-1.5 text-sm text-slate-700 rounded-lg cursor-pointer select-none outline-none data-[highlighted]:bg-indigo-50 data-[highlighted]:text-indigo-700"
                    >
                      <SlidersHorizontal className="w-4 h-4 shrink-0" />
                      <span>自訂匯出 ProPresenter...</span>
                    </ContextMenu.Item>

                    <ContextMenu.Separator className="my-1 border-t border-slate-100" />

                    <ContextMenu.Item
                      onSelect={() => handleCopyLyrics(song)}
                      className="flex items-center gap-2 px-2.5 py-1.5 text-sm text-slate-700 rounded-lg cursor-pointer select-none outline-none data-[highlighted]:bg-indigo-50 data-[highlighted]:text-indigo-700"
                    >
                      <Copy className="w-4 h-4 shrink-0" />
                      <span>複製純文字歌詞</span>
                    </ContextMenu.Item>
                    <ContextMenu.Item
                      onSelect={() => handleCopyLink(song)}
                      className="flex items-center gap-2 px-2.5 py-1.5 text-sm text-slate-700 rounded-lg cursor-pointer select-none outline-none data-[highlighted]:bg-indigo-50 data-[highlighted]:text-indigo-700"
                    >
                      <Link2 className="w-4 h-4 shrink-0" />
                      <span>複製歌曲連結</span>
                    </ContextMenu.Item>
                    <ContextMenu.Item
                      onSelect={() =>
                        window.open(
                          `/songs/${song.id}`,
                          "_blank",
                          "noopener,noreferrer",
                        )
                      }
                      className="flex items-center gap-2 px-2.5 py-1.5 text-sm text-slate-700 rounded-lg cursor-pointer select-none outline-none data-[highlighted]:bg-indigo-50 data-[highlighted]:text-indigo-700"
                    >
                      <ExternalLink className="w-4 h-4 shrink-0" />
                      <span>在新分頁開啟</span>
                    </ContextMenu.Item>
                  </ContextMenu.Content>
                </ContextMenu.Portal>
              </ContextMenu.Root>
            );
          })}
        </div>
      ) : (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-semibold text-slate-700">
            找不到符合條件的詩歌
          </h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto">
            請嘗試使用其他關鍵字、簡化搜尋字詞，或清除分類標籤過濾。
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-xl text-xs font-semibold hover:bg-indigo-100 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>重設所有過濾條件</span>
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-lg border text-sm font-medium transition-all ${
            toast.isError
              ? "bg-rose-50 text-rose-800 border-rose-200"
              : "bg-slate-900 text-white border-slate-800"
          }`}
        >
          {toast.isError ? (
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          ) : (
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
};
