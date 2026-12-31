import React, { useState, useEffect } from "react";
import type { SongData } from "@/content.config";
import { LyricsViewer } from "./LyricsViewer";
import { flow } from "@/stores/settings";

export interface SongViewContainerProps {
  song: SongData;
}

export const SongViewContainer: React.FC<SongViewContainerProps> = ({
  song,
}) => {
  const defaultKey = song.meta.originalKey;
  const [currentKey, setCurrentKey] = useState<string | undefined>(defaultKey);
  const [currentFlow, setCurrentFlow] = useState<number[] | undefined>(
    undefined,
  );
  const [customFlow, setCustomFlow] = useState<string[] | undefined>(undefined);
  const [currentHash, setCurrentHash] = useState("");

  useEffect(() => {
    const paramsHash = () => {
      if (typeof window === "undefined") return;
      const hash = window.location.hash;
      setCurrentHash(decodeURIComponent(hash));

      // #{key}---{flow}---{customFlow}[---{encodedPlaylist}]
      const rawHash = hash.startsWith("#") ? hash.slice(1) : hash;
      const parts = rawHash.split("---");
      if (parts.length >= 3) {
        const safeDecode = (val: string) => {
          try {
            return decodeURIComponent(val);
          } catch {
            return val;
          }
        };
        const keyParam = safeDecode(parts[0] || "");
        const flowParam = parts[1] ?? "";
        const customFlowParam = safeDecode(parts[2] || "");

        if (keyParam) {
          setCurrentKey(keyParam);
        }
        if (customFlowParam) {
          setCustomFlow(customFlowParam.split(","));
        }
        if (flowParam) {
          const flowArray = flowParam
            .split(",")
            .map((tag) => {
              return parseInt(tag, 10);
            })
            .filter((tag) => !isNaN(tag));
          setCurrentFlow(flowArray.length > 0 ? flowArray : undefined);
          flow.set(flowArray.length > 0 ? flowArray : undefined);
        }
        return;
      }

      const queryKey = new URLSearchParams(window.location.search)
        .get("key")
        ?.trim();
      if (queryKey) {
        setCurrentKey(queryKey);
      }
    };

    paramsHash();
    window.addEventListener("hashchange", paramsHash);
    return () => {
      window.removeEventListener("hashchange", paramsHash);
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Main Lyrics Display */}
      <LyricsViewer
        song={song}
        originalKey={defaultKey}
        currentKey={currentKey}
        onKeyChange={setCurrentKey}
        currentFlow={currentFlow}
        customFlow={customFlow}
      />
    </div>
  );
};
