import React, { useState, useEffect, useMemo } from "react";
import type { SongWithId } from "@/content.config";
import {
  getFlowName,
  getFlowTagByIndex,
  formatFlowTagName,
  getFlowColor,
} from "@/constants/flow";
import { getLanguageName } from "@/constants/languages";
import {
  decodePlaylist,
  buildPlaylistSongMaps,
  formatPlaylistOutline,
  type PlaylistPayload,
} from "@/utils/playlistEncoder";
import {
  analyzeYoutubeUrl,
  buildAutoYoutubePlaylist,
} from "@/utils/youtube";
import { YoutubePreview } from "@/components/YoutubePreview";
import {
  Calendar,
  Music,
  Share2,
  Check,
  ArrowRight,
  Sparkles,
  Layers,
  Edit3,
  MessageSquare,
  FileText,
  Download,
  ListVideo,
  ExternalLink,
  ChevronUp,
  ChevronDown,
  AlertCircle,
} from "lucide-react";
import {
  PlaylistProModal,
  type PlaylistSongItem,
} from "@/components/PlaylistProModal";
import {
  SectionLyricsTooltip,
  getSectionLyricsText,
  useSectionLyricsTooltip,
} from "@/components/SectionLyricsTooltip";

export interface PlaylistViewerProps {
  availableSongs: SongWithId[];
}

export const PlaylistViewer: React.FC<PlaylistViewerProps> = ({
  availableSongs,
}) => {
  const [payload, setPayload] = useState<PlaylistPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedOutline, setCopiedOutline] = useState(false);
  const [currentHash, setCurrentHash] = useState("");
  const [isYoutubeExpanded, setIsYoutubeExpanded] = useState(true);

  // Map song ID to song data (merging official library + playlist custom songs)
  const { mergedMap: songMap, isCustomSong } = useMemo(() => {
    return buildPlaylistSongMaps(availableSongs, payload?.cs);
  }, [availableSongs, payload?.cs]);

  const [isProModalOpen, setIsProModalOpen] = useState(false);
  const {
    tooltip: sectionTooltip,
    showTooltip: showSectionTooltip,
    hideTooltip: hideSectionTooltip,
  } = useSectionLyricsTooltip();

  // List of valid song items in the playlist
  const playlistSongs = useMemo<PlaylistSongItem[]>(() => {
    if (!payload || !payload.s) return [];
    const list: PlaylistSongItem[] = [];
    payload.s.forEach((item, index) => {
      if (item.t) return;
      const song = songMap.get(item.id);
      if (song) {
        list.push({ item, song, index, isCustom: isCustomSong(item.id) });
      }
    });
    return list;
  }, [payload, songMap, isCustomSong]);

  const isYoutubeEnabled = payload ? payload.yt !== false : false;
  const customYoutubeRawUrl =
    typeof payload?.ytUrl === "string" ? payload.ytUrl.trim() : "";

  const customYoutubeAnalysis = useMemo(() => {
    if (!isYoutubeEnabled || !customYoutubeRawUrl) return null;
    return analyzeYoutubeUrl(customYoutubeRawUrl);
  }, [isYoutubeEnabled, customYoutubeRawUrl]);

  const customYoutube = customYoutubeAnalysis?.target ?? null;

  const autoYoutube = useMemo(() => {
    if (!isYoutubeEnabled || customYoutubeRawUrl || !payload) return null;
    return buildAutoYoutubePlaylist(payload.s, songMap);
  }, [isYoutubeEnabled, customYoutubeRawUrl, payload, songMap]);

  const activeYoutubeEmbedUrl = customYoutube
    ? customYoutube.embedUrl
    : autoYoutube?.embedUrl || null;
  const activeYoutubeExternalUrl = customYoutube
    ? customYoutube.externalUrl
    : autoYoutube?.externalUrl || null;
  const hasInvalidCustomYoutube =
    isYoutubeEnabled && Boolean(customYoutubeRawUrl) && !customYoutube;

  // Decode hash on mount and hashchange
  useEffect(() => {
    const parseHash = () => {
      if (typeof window === "undefined") return;
      const hash = window.location.hash;
      setCurrentHash(hash);

      if (hash.startsWith("#data=")) {
        const encoded = hash.slice(6);
        const decoded = decodePlaylist(encoded);
        setPayload(decoded);

        try {
          const { t, d, s } = decoded || {};
          document.title = t
            ? `${t} - Lyrics Library`
            : "敬拜歌單 - Lyrics Library";
          document
            .querySelector('meta[name="description"]')
            ?.setAttribute(
              "content",
              (d ? `歌單日期：${d}` : "") +
                `，共收錄 ${s?.length || 0} 首詩歌流程。`,
            );
        } catch (error) {
          console.error("Failed to update meta description: ", error);
        }
      } else {
        setPayload(null);
      }
      setLoading(false);
    };

    parseHash();
    window.addEventListener("hashchange", parseHash);
    return () => window.removeEventListener("hashchange", parseHash);
  }, []);

  // Copy share URL
  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(window.location.href);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = window.location.href;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
          (
            document as unknown as { execCommand: (cmd: string) => boolean }
          ).execCommand("copy");
        } catch {
          // ignore
        }
        document.body.removeChild(textArea);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch (err) {
      console.error("Failed to copy: ", err);
    }
  };

  // Copy outline text
  const handleCopyOutline = async () => {
    if (!payload) return;

    const outlineMap = new Map<
      string,
      {
        titleA: string;
        titleB?: string;
        originalKey?: string;
        sections?: { name: string }[];
        languages?: { a: string; b?: string };
      }
    >();
    songMap.forEach((s) => {
      outlineMap.set(s.id, {
        titleA: s.meta.title.a,
        titleB: s.meta.title.b,
        originalKey: s.meta.originalKey,
        sections: s.sections,
        languages: s.meta.languages,
      });
    });

    const outline = formatPlaylistOutline(payload, outlineMap);

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(outline);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = outline;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
          (
            document as unknown as { execCommand: (cmd: string) => boolean }
          ).execCommand("copy");
        } catch {
          // ignore
        }
        document.body.removeChild(textArea);
      }
      setCopiedOutline(true);
      setTimeout(() => setCopiedOutline(false), 2000);
    } catch (err) {
      console.error("Failed to copy outline: ", err);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-slate-400">載入歌單中...</div>;
  }

  if (!payload || !payload.s || payload.s.length === 0) {
    return (
      <div className="p-12 sm:p-16 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-6 max-w-2xl mx-auto">
        <div className="w-16 h-16 rounded-full bg-indigo-50 text-indigo-600 mx-auto flex items-center justify-center">
          <Music className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-slate-900">無活動歌單資料</h1>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            目前網址中尚未包含編碼後的歌單資訊。您可以立即使用歌單產生器挑選曲目並產生活動歌單分享連結！
          </p>
        </div>

        <div className="pt-2">
          <a
            href="/tools/playlist-builder"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md transition-all active:scale-95"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>前往歌單產生器建立歌單</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header Card */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-indigo-600 font-semibold text-xs uppercase tracking-wider">
              <Layers className="w-4 h-4" />
              <span>Playlist</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              {payload.t || "主日敬拜歌單"}
            </h1>

            {payload.d && (
              <div className="flex items-center gap-2 text-sm text-slate-500 font-medium pt-1">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>{payload.d}</span>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={`/tools/playlist-builder${currentHash}`}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all border border-slate-200 active:scale-95"
              title="載入此歌單至產生器進行編輯"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>編輯歌單</span>
            </a>

            <button
              type="button"
              onClick={handleCopyOutline}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border shadow-sm ${
                copiedOutline
                  ? "bg-emerald-600 text-white border-emerald-600"
                  : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200 active:scale-95"
              }`}
            >
              {copiedOutline ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>已複製大綱</span>
                </>
              ) : (
                <>
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>複製通知大綱</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-sm ${
                copiedLink
                  ? "bg-emerald-600 text-white"
                  : "bg-indigo-600 hover:bg-indigo-700 text-white active:scale-95"
              }`}
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>已複製連結</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>分享歌單網址</span>
                </>
              )}
            </button>

            {playlistSongs.length > 0 && (
              <button
                type="button"
                onClick={() => setIsProModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-amber-100 transition-all border border-slate-200 shadow-sm active:scale-95"
                title="下載此歌單所有詩歌的 ProPresenter 檔案"
              >
                <Download className="w-3.5 h-3.5 text-amber-100" />
                <span>下載 ProPresenter</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-500 pt-4 border-t border-slate-100">
          <span>
            共收錄 {payload.s.filter((item) => !item.t).length} 首詩歌流程
          </span>
          <span className="text-slate-400">
            點擊曲目直接開啟即時調性歌詞
          </span>
        </div>
      </div>

      {/* Embedded YouTube Playlist */}
      {activeYoutubeEmbedUrl ? (
        <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center">
                <ListVideo className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">
                    YouTube 播放列表
                  </h2>
                  {customYoutube ? (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100 text-[11px] font-semibold">
                      自訂
                      {customYoutube.kind === "playlist" ? "播放清單" : "影片"}
                    </span>
                  ) : autoYoutube ? (
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/80 text-[11px] font-semibold">
                      自動彙整 · {autoYoutube.tracks.length} 首
                    </span>
                  ) : null}
                </div>
                {!customYoutube &&
                  autoYoutube &&
                  autoYoutube.skippedSongTitles.length > 0 && (
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      未包含無 YouTube 連結之曲目：
                      {autoYoutube.skippedSongTitles.join("、")}
                    </p>
                  )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeYoutubeExternalUrl && (
                <a
                  href={activeYoutubeExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-200 transition-colors"
                >
                  <span>在 YouTube 開啟</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setIsYoutubeExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
              >
                <span>{isYoutubeExpanded ? "收合" : "展開"}</span>
                {isYoutubeExpanded ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {isYoutubeExpanded && (
            <YoutubePreview
              embedUrl={activeYoutubeEmbedUrl}
              externalUrl={activeYoutubeExternalUrl}
              title={`${payload.t || "敬拜歌單"} - YouTube 播放列表`}
              statusDetail={
                customYoutube
                  ? `正在載入自訂 YouTube ${customYoutube.kind === "playlist" ? "播放清單" : "影片"}`
                  : autoYoutube
                    ? `正在載入自動彙整清單 · 共 ${autoYoutube.tracks.length} 首`
                    : undefined
              }
            />
          )}
        </div>
      ) : hasInvalidCustomYoutube ? (
        <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200/80 text-xs text-amber-800 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            無法解析此歌單的自訂 YouTube 播放列表連結
            {customYoutubeAnalysis?.error
              ? `（${customYoutubeAnalysis.error}）`
              : ""}
            ，請前往「編輯歌單」確認網址與時間格式是否正確。
          </span>
        </div>
      ) : null}

      {/* Playlist Timeline Items */}
      <div className="space-y-4">
        {payload.s.map((item, index) => {
          if (item.t === "H") {
            return (
              <div
                key={`${item.id}-${index}`}
                className={
                  "text-lg font-bold text-slate-900 py-2 px-4 bg-transparent border-slate-200/80 rounded-xl" +
                  (index < payload.s.length - 1 &&
                  payload.s[index + 1].t !== "S"
                    ? " border-b"
                    : "")
                }
              >
                {item.note || "標題"}
              </div>
            );
          } else if (item.t === "D") {
            return (
              <div
                key={`${item.id}-${index}`}
                className="text-sm text-slate-700 py-2 px-4 bg-transparent text-ellipsis whitespace-pre-wrap"
              >
                {item.note || "說明"}
              </div>
            );
          } else if (item.t === "S") {
            return (
              <div
                key={`${item.id}-${index}`}
                className="h-0.5 border-collapse border-t border-slate-400/80 shadow-sm"
              ></div>
            );
          }

          const song = songMap.get(item.id);
          const isCustom = isCustomSong(item.id);
          const originalKey = song?.meta.originalKey?.trim() || "";
          const resolvedKey =
            item.k !== undefined ? item.k.trim() : originalKey;
          const displayKey =
            resolvedKey && resolvedKey !== "-" ? resolvedKey : "";
          const displayBpm =
            item.bpm !== undefined
              ? item.bpm.trim()
              : song?.meta.bpm !== undefined
                ? String(song.meta.bpm)
                : "";
          const flow = item.flow || [];
          const customFlow = item.customFlow || [];
          const sondIndex = playlistSongs.findIndex((s) => s.item === item);
          const encodedPlaylist = currentHash.startsWith("#data=")
            ? currentHash.slice(6)
            : "";

          const songUrl = isCustom
            ? `/songs/custom#item=${index}&data=${encodedPlaylist}`
            : encodedPlaylist.length > 1500
              ? `/songs/${item.id}#${encodeURIComponent(displayKey || originalKey || "C")}---${flow.join(",")}---${encodeURIComponent(customFlow.join(","))}---${encodedPlaylist}`
              : `/songs/${item.id}?playlist=${encodeURIComponent(encodedPlaylist)}` +
                `#${encodeURIComponent(displayKey || originalKey || "C")}---${flow.join(",")}---${encodeURIComponent(customFlow.join(","))}`;

          return (
            <div
              key={`${item.id}-${index}`}
              className="group block p-6 bg-white rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-indigo-300 transition-all space-y-4"
            >
              {/* Header row */}
              {song ? (
                <a
                  href={songUrl}
                  className="flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <span className="w-10 h-10 rounded-2xl bg-indigo-50 group-hover:bg-indigo-600 group-hover:text-white text-indigo-700 font-mono text-base font-bold flex items-center justify-center transition-colors shadow-sm">
                      {sondIndex + 1}
                    </span>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                          {song.meta.title.a}
                        </h2>
                        {isCustom && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/80 text-[11px] font-semibold">
                            自訂曲目
                          </span>
                        )}
                      </div>
                      {song.meta.title.b && (
                        <span className="text-xs text-slate-400 font-normal">
                          {song.meta.title.b}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex flex-col gap-2">
                      {/* Key Badge */}
                      {displayKey ? (
                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold font-mono">
                          <Music className="w-3.5 h-3.5 text-amber-600" />
                          <span>Key: {displayKey}</span>
                        </div>
                      ) : null}
                      {displayBpm && (
                        <div className="ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold font-mono">
                          <span className="font-normal text-slate-400">
                            BPM:
                          </span>
                          <span>{displayBpm}</span>
                        </div>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform pl-1">
                      <span>檢視</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </a>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-4 opacity-75">
                  <div className="flex items-center gap-4">
                    <span className="w-10 h-10 rounded-2xl bg-slate-100 text-slate-400 font-mono text-base font-bold flex items-center justify-center">
                      ?
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-slate-700">
                        {item.id}
                      </h2>
                      <p className="text-xs text-rose-500">
                        找不到此曲目資料（可能已從曲庫移除或連結未包含自訂歌曲）
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Flow Sequence Chips */}
              {flow.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-500">
                    歌序：
                  </div>
                  <div className="!mt-0 inline-block items-center">
                    {flow.map((tagId, tIndex) => {
                      const rawTag = getFlowTagByIndex(
                        tagId,
                        song?.sections,
                        customFlow,
                      );
                      const secondaryLanguage =
                        getLanguageName(song?.meta.languages?.b?.trim()) || "";
                      const tag = formatFlowTagName(
                        tagId,
                        rawTag,
                        secondaryLanguage,
                      );
                      const tagColor = getFlowColor(rawTag);
                      const isBasicSection =
                        Math.abs(tagId) >= 1 &&
                        Math.abs(tagId) <= (song?.sections.length || 0);
                      const sectionLyrics = isBasicSection
                        ? getSectionLyricsText(
                            song?.sections[Math.abs(tagId) - 1],
                            tagId < 0,
                          )
                        : "";

                      return (
                        <div
                          className="mt-1 inline-block text-wrap items-center"
                          key={tIndex}
                        >
                          <span
                            onMouseEnter={(e) => {
                              if (sectionLyrics) {
                                showSectionTooltip(
                                  e,
                                  tag,
                                  sectionLyrics,
                                  "flow",
                                );
                              }
                            }}
                            onMouseLeave={hideSectionTooltip}
                            className="px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold border border-indigo-100/80"
                            style={{
                              backgroundColor: tagColor + "22",
                              color: tagColor,
                              borderColor: tagColor + "44",
                            }}
                          >
                            {tag}
                          </span>
                          {tIndex < flow.length - 1 && (
                            <>
                              <span style={{ fontSize: 0 }}> </span>
                              <span className="text-slate-300 text-xs select-none mx-1">
                                ➔
                              </span>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Worship Leader / Musician Note */}
              {item.note && (
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/60 text-xs text-slate-700 flex items-start gap-2">
                  <MessageSquare className="w-3.5 h-3.5 text-indigo-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-slate-900">
                      樂手/敬拜備註：
                    </span>
                    <span className="text-slate-600 ml-1">{item.note}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <PlaylistProModal
        isOpen={isProModalOpen}
        onClose={() => setIsProModalOpen(false)}
        playlistTitle={payload.t || "敬拜歌單"}
        playlistDate={payload.d}
        songs={playlistSongs}
      />

      <SectionLyricsTooltip tooltip={sectionTooltip} />
    </div>
  );
};
