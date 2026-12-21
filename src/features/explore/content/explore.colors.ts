/** Explore-specific colors from Figma; keep map circles and their legend in sync. */
export const EXPLORE_COLORS = {
  searchBorder: "#785284",
  /** Figma 9376:267165 tab-atom active: Text & icon-Brand 1 #785284 (light). */
  activeTab: "#785284",
  inactiveTab: "#5D5D5D",
  sightingsStroke: "#22C55E",
  sightingsFill: "#159945",
  sightingsOpacity: 0.2,
  sightingsBackground: "rgba(21,153,69,0.2)",
  /** PRD selected area uses orange, distinct from green sightings. */
  selectedStroke: "#E87524",
  selectedFill: "#E87524",
  selectedOpacity: 0.2,
  selectedBackground: "rgba(232,117,36,0.2)",
  /** Dark mode "Selected Area": match selected cluster fill/stroke. */
  selectedStrokeDark: "#FF9648",
  selectedFillDark: "#FF9648",
  selectedBackgroundDark: "rgba(232,117,36,0.2)",
  /** Brand outline along the home/catalogue map-banner edge. */
  mapOutlineLight: "#785284",
  mapOutlineDark: "#16B6B4",
  /** Thin border around the standalone Catalogue map panel. */
  panelBorderLight: "#EAD3AD",
  panelBorderDark: "#3A2E1C",
} as const;
