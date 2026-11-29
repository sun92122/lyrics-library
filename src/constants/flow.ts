import { getLanguageName } from "./languages";

export interface FlowMapping {
  $V: string;
  $V1: string;
  $V2: string;
  $V3: string;
  $V4: string;
  $V5: string;
  $V6: string;
  $C: string;
  $C1: string;
  $C2: string;
  $C3: string;
  $C4: string;
  $B: string;
  $B1: string;
  $B2: string;
  $B3: string;
  $PC: string;
  $T: string;
  $I: string;
  $E: string;
  $O: string;
  $Inter: string;
  $Vamp: string;
  $Turnaround: string;
  $Blank: string;
  $Title: string;
  $Prayer: string;
  $Worship: string;
  default: string;
}

export const EX_FLOWS = ["$I", "$Inter", "$Worship", "$Prayer", "$O"] as const;

export const FLOW_SECTION_OFFSET = 1; // 1 ~ n represents sections[0 ~ n-1]
export const FLOW_EX_BASE = 1001; // 1001 ~ 1005 represents EX_FLOWS
export const FLOW_CUSTOM_BASE = 2000; // 2000+ represents customFlow

export const FLOW_STYLE: FlowMapping = {
  $V: "#0077CC",
  $V1: "#0077CC",
  $V2: "#005999",
  $V3: "#003C66",
  $V4: "#0068B3",
  $V5: "#004A80",
  $V6: "#002D4D",
  $C: "#CC004E",
  $C1: "#CC004E",
  $C2: "#99003B",
  $C3: "#660027",
  $C4: "#B30044",
  $B: "#7600CC",
  $B1: "#7600CC",
  $B2: "#590099",
  $B3: "#3B0066",
  $PC: "#CC298B",
  $T: "#CC2929",
  $I: "#B3A724",
  $E: "#998F1F",
  $O: "#7E7619",
  $Inter: "#24B34C",
  $Vamp: "#24B34C",
  $Turnaround: "#24B34C",
  $Blank: "#888888",
  $Title: "#888888",
  $Prayer: "#888888",
  $Worship: "#888888",
  default: "#4338CA",
} as const;

export const FLOW_ALIASES: Record<string, string> = {
  // magical's
  V: "$V",
  V1: "$V1",
  V2: "$V2",
  V3: "$V3",
  V4: "$V4",
  V5: "$V5",
  V6: "$V6",
  C: "$C",
  C1: "$C1",
  C2: "$C2",
  C3: "$C3",
  C4: "$C4",
  B: "$B",
  B1: "$B1",
  B2: "$B2",
  B3: "$B3",
  PC: "$PC",
  T: "$T",
  Tag: "$T",
  I: "$I",
  Intro: "$I",
  E: "$E",
  Ending: "$E",
  O: "$O",
  Outro: "$O",
  Inter: "$Inter",
  Interlude: "$Inter",
  Blank: "$Blank",
  Vamp: "$Vamp",
  Turnaround: "$Turnaround",
  Title: "$Title",
  自由敬拜: "$Worship",
  禱告: "$Prayer",
  // propresenter english
  verse: "$V",
  "verse 1": "$V1",
  "verse 2": "$V2",
  "verse 3": "$V3",
  "verse 4": "$V4",
  "verse 5": "$V5",
  "verse 6": "$V6",
  chorus: "$C",
  "chorus 1": "$C1",
  "chorus 2": "$C2",
  "chorus 3": "$C3",
  "chorus 4": "$C4",
  bridge: "$B",
  "bridge 1": "$B1",
  "bridge 2": "$B2",
  "bridge 3": "$B3",
  "pre-chorus": "$PC",
  tag: "$T",
  intro: "$I",
  ending: "$E",
  outro: "$O",
  interlude: "$Inter",
  vamp: "$Vamp",
  turnaround: "$Turnaround",
  blank: "$Blank",
  title: "$Title",
  // propresenter traditional chinese
  主歌: "$V",
  主歌1: "$V1",
  主歌2: "$V2",
  主歌3: "$V3",
  主歌4: "$V4",
  主歌5: "$V5",
  主歌6: "$V6",
  副歌: "$C",
  副歌1: "$C1",
  副歌2: "$C2",
  副歌3: "$C3",
  副歌4: "$C4",
  橋段: "$B",
  橋段1: "$B1",
  橋段2: "$B2",
  橋段3: "$B3",
  導歌: "$PC",
  副歌預熱: "$PC",
  標籤: "$T",
  前奏: "$I",
  結尾: "$E",
  即興伴奏: "$Vamp",
  轉折: "$Turnaround",
  尾奏: "$O",
  間奏: "$Inter",
  空白: "$Blank",
  標題: "$Title",
  // propresenter simplified chinese
  桥段: "$B",
  桥段1: "$B1",
  桥段2: "$B2",
  桥段3: "$B3",
  导歌: "$PC",
  副歌预热: "$PC",
  标签: "$T",
  结尾: "$E",
  间奏: "$Inter",
  即兴伴奏: "$Vamp",
  变调: "$Turnaround",
  标题: "$Title",
  // ??
  verse1: "$V1",
  verse2: "$V2",
  verse3: "$V3",
  verse4: "$V4",
  verse5: "$V5",
  verse6: "$V6",
  chorus1: "$C1",
  chorus2: "$C2",
  chorus3: "$C3",
  chorus4: "$C4",
  bridge1: "$B1",
  bridge2: "$B2",
  bridge3: "$B3",
  PreChorus: "$PC",
} as const;

export const FLOW_NAMES: Record<string, FlowMapping> = {
  Magical: {
    $V: "V",
    $V1: "V1",
    $V2: "V2",
    $V3: "V3",
    $V4: "V4",
    $V5: "V5",
    $V6: "V6",
    $C: "C",
    $C1: "C1",
    $C2: "C2",
    $C3: "C3",
    $C4: "C4",
    $B: "B",
    $B1: "B1",
    $B2: "B2",
    $B3: "B3",
    $PC: "PC",
    $T: "Tag",
    $I: "前奏",
    $E: "E",
    $O: "尾奏",
    $Inter: "間奏",
    $Vamp: "Vamp",
    $Turnaround: "Turnaround",
    $Blank: "Blank",
    $Title: "Title",
    $Prayer: "禱告",
    $Worship: "自由敬拜",
    default: "",
  },
  ProPresenter: {
    $V: "Verse",
    $V1: "Verse 1",
    $V2: "Verse 2",
    $V3: "Verse 3",
    $V4: "Verse 4",
    $V5: "Verse 5",
    $V6: "Verse 6",
    $C: "Chorus",
    $C1: "Chorus 1",
    $C2: "Chorus 2",
    $C3: "Chorus 3",
    $C4: "Chorus 4",
    $B: "Bridge",
    $B1: "Bridge 1",
    $B2: "Bridge 2",
    $B3: "Bridge 3",
    $PC: "Pre-Chorus",
    $T: "Tag",
    $I: "Intro",
    $E: "Ending",
    $O: "Outro",
    $Inter: "Interlude",
    $Vamp: "Vamp",
    $Turnaround: "Turnaround",
    $Blank: "Blank",
    $Title: "Title",
    $Prayer: "Prayer",
    $Worship: "Worship",
    default: "",
  },
  繁體中文: {
    $V: "主歌",
    $V1: "主歌1",
    $V2: "主歌2",
    $V3: "主歌3",
    $V4: "主歌4",
    $V5: "主歌5",
    $V6: "主歌6",
    $C: "副歌",
    $C1: "副歌1",
    $C2: "副歌2",
    $C3: "副歌3",
    $C4: "副歌4",
    $B: "橋段",
    $B1: "橋段1",
    $B2: "橋段2",
    $B3: "橋段3",
    $PC: "導歌",
    $T: "標籤",
    $I: "前奏",
    $E: "結尾",
    $O: "尾奏",
    $Inter: "間奏",
    $Vamp: "即興伴奏",
    $Turnaround: "轉折",
    $Blank: "空白",
    $Title: "標題",
    $Prayer: "禱告",
    $Worship: "自由敬拜",
    default: "",
  },
  簡體中文: {
    $V: "主歌",
    $V1: "主歌1",
    $V2: "主歌2",
    $V3: "主歌3",
    $V4: "主歌4",
    $V5: "主歌5",
    $V6: "主歌6",
    $C: "副歌",
    $C1: "副歌1",
    $C2: "副歌2",
    $C3: "副歌3",
    $C4: "副歌4",
    $B: "桥段",
    $B1: "桥段1",
    $B2: "桥段2",
    $B3: "桥段3",
    $PC: "副歌预热",
    $T: "标签",
    $I: "前奏",
    $E: "结尾",
    $O: "尾奏",
    $Inter: "间奏",
    $Vamp: "即兴伴奏",
    $Turnaround: "变调",
    $Blank: "空白",
    $Title: "标题",
    $Prayer: "禱告",
    $Worship: "自由敬拜",
    default: "",
  },
} as const;

export const getFlowName = (
  flow: string,
  nameSet: keyof typeof FLOW_NAMES = "Magical",
): string => {
  return flow in FLOW_NAMES[nameSet]
    ? FLOW_NAMES[nameSet][flow as keyof FlowMapping]
    : flow in FLOW_ALIASES
      ? FLOW_NAMES[nameSet][FLOW_ALIASES[flow] as keyof FlowMapping]
      : flow;
};

/**
 * Matches a line of raw lyrics text against known section headers/aliases.
 */
export function matchFlowAlias(line: string): {
  isValid: boolean;
  sectionName: string;
} {
  const trimmed = line.trim();
  if (!trimmed) return { isValid: false, sectionName: "" };

  const candidates: string[] = [];

  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    candidates.push(trimmed.slice(1, -1).trim());
  }
  if (trimmed.startsWith("#")) {
    candidates.push(trimmed.replace(/^#+\s*/, "").trim());
  }
  candidates.push(trimmed.replace(/:$/, "").trim());

  for (const cand of candidates) {
    if (!cand) continue;

    const candLower = cand.toLowerCase();
    const candNoSpace = candLower.replace(/\s+/g, "");
    const candWithoutDollar = cand.startsWith("$") ? cand.slice(1) : cand;
    const candWithoutDollarLower = candWithoutDollar.toLowerCase();
    const candWithoutDollarNoSpace = candWithoutDollarLower.replace(/\s+/g, "");

    const resolved =
      FLOW_ALIASES[cand] ||
      FLOW_ALIASES[candLower] ||
      FLOW_ALIASES[candNoSpace] ||
      FLOW_ALIASES[candWithoutDollar] ||
      FLOW_ALIASES[candWithoutDollarLower] ||
      FLOW_ALIASES[candWithoutDollarNoSpace] ||
      (cand.startsWith("$") &&
      (cand in FLOW_STYLE ||
        cand in FLOW_NAMES["Magical"] ||
        cand in FLOW_NAMES["ProPresenter"] ||
        cand in FLOW_NAMES["繁體中文"] ||
        cand in FLOW_NAMES["簡體中文"])
        ? cand
        : undefined);

    if (typeof resolved === "string" && resolved.startsWith("$")) {
      return { isValid: true, sectionName: resolved };
    }
  }

  return { isValid: false, sectionName: "" };
}

/**
 * Resolves an arrangement/flow tag ID into its section name or flow string.
 * - 1 ~ n or -1 ~ -n: sections[abs(tagId) - 1].name
 * - 1001 ~ 1005: EX_FLOWS[tagId - 1001]
 * - 2000+: customFlow[tagId - 2000]
 */
export function getFlowTagByIndex(
  tagId: number,
  sections?: { name: string }[] | null,
  customFlow?: string[] | null,
): string {
  const sectionsCount = sections?.length || 0;
  const absId = Math.abs(tagId);
  if (absId >= FLOW_SECTION_OFFSET && absId <= sectionsCount) {
    return sections![absId - FLOW_SECTION_OFFSET].name;
  }
  if (tagId >= FLOW_EX_BASE && tagId < FLOW_EX_BASE + EX_FLOWS.length) {
    return EX_FLOWS[tagId - FLOW_EX_BASE];
  }
  if (tagId >= FLOW_CUSTOM_BASE) {
    return customFlow?.[tagId - FLOW_CUSTOM_BASE] ?? "?";
  }
  return "?";
}

/**
 * Returns formatted flow tag name for display, taking inverted bilingual tags into account.
 * E.g., if tagId < 0 and secondaryLanguage is "中文", returns "V（中文）".
 */
export function formatFlowTagName(
  tagId: number,
  rawTag: string,
  secondaryLanguage?: string,
  nameSet: keyof typeof FLOW_NAMES = "Magical",
): string {
  const name = getFlowName(rawTag, nameSet);
  if (tagId < 0) {
    const langDisplay = getLanguageName(secondaryLanguage);
    const langSuffix = langDisplay?.trim();
    return langSuffix ? `${name}（${langSuffix}）` : `${name}（次）`;
  }
  return name;
}

/**
 * Returns the hex color string for a flow tag or its alias.
 */
export function getFlowColor(tag: string): string {
  if (!tag || tag === "?") return FLOW_STYLE["default"];
  return (
    FLOW_STYLE[tag as keyof FlowMapping] ??
    FLOW_STYLE[FLOW_ALIASES[tag] as keyof FlowMapping] ??
    FLOW_STYLE["default"]
  );
}
