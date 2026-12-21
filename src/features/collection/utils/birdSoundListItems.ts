import { COLLECTION_STRINGS } from "../../../config/strings/collection.strings";

export type BirdSoundListItem = {
  id: string;
  url: string;
  title: string;
  durationLabel?: string;
  durationSec?: number;
  isUserRecording?: boolean;
  metaLine?: string;
};

function formatRecordingTimestamp(iso?: string): string | undefined {
  if (!iso?.trim()) return undefined;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return undefined;
  const d = new Date(t);
  const month = d.toLocaleString("en-US", { month: "short" });
  const day = d.getDate();
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${month} ${day}, ${hh}:${mm}`;
}

export function formatBirdSoundDuration(seconds?: number): string | undefined {
  if (seconds == null || !Number.isFinite(seconds) || seconds <= 0) {
    return undefined;
  }
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function catalogSoundTitle(url: string): string {
  const strings = COLLECTION_STRINGS.birdDetails.sounds;
  const lower = url.toLowerCase();
  if (lower.includes("song")) {
    return strings.songsPrefix;
  }
  if (lower.includes("call")) {
    return strings.callsPrefix;
  }
  return strings.callPrefix;
}

export function isBirdSongUrl(url: string): boolean {
  return url.toLowerCase().includes("song");
}

export function isBirdCallUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return lower.includes("call") && !lower.includes("song");
}

function asUrlList(value?: string[]): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((url) => typeof url === "string" && url.trim().length > 0);
}

export function buildBirdSoundListItems(input: {
  soundUrls?: string[];
  userCapturedSounds?: string[];
  customLocation?: string;
  createdAt?: string;
  updatedAt?: string;
  durationsSec?: Record<string, number>;
}): BirdSoundListItem[] {
  const strings = COLLECTION_STRINGS.birdDetails.sounds;
  const userUrls = asUrlList(input.userCapturedSounds);
  const catalogUrls = asUrlList(input.soundUrls).filter(
    (url) => !userUrls.includes(url)
  );
  const items: BirdSoundListItem[] = [];
  const metaParts = [
    formatRecordingTimestamp(input.createdAt ?? input.updatedAt),
    input.customLocation?.trim(),
  ].filter(Boolean);

  userUrls.forEach((url, index) => {
    items.push({
      id: `user-${url}-${index}`,
      url,
      title: strings.sampleTitle,
      isUserRecording: true,
      metaLine: metaParts.length ? metaParts.join(" • ") : undefined,
      durationLabel: formatBirdSoundDuration(input.durationsSec?.[url]),
      durationSec: input.durationsSec?.[url],
    });
  });

  const calls: string[] = [];
  const songs: string[] = [];
  const otherCatalog: string[] = [];
  catalogUrls.forEach((url) => {
    if (isBirdSongUrl(url)) songs.push(url);
    else if (isBirdCallUrl(url)) calls.push(url);
    else otherCatalog.push(url);
  });

  const pushCatalog = (url: string, index: number, title: string) => {
    items.push({
      id: `catalog-${url}-${index}`,
      url,
      title,
      durationLabel: formatBirdSoundDuration(input.durationsSec?.[url]),
      durationSec: input.durationsSec?.[url],
    });
  };

  calls.forEach((url, index) => {
    pushCatalog(url, index, `${catalogSoundTitle(url)} ${index + 1}`);
  });
  otherCatalog.forEach((url, index) => {
    pushCatalog(
      url,
      calls.length + index,
      `${catalogSoundTitle(url)} ${calls.length + index + 1}`
    );
  });
  songs.forEach((url, index) => {
    pushCatalog(
      url,
      calls.length + otherCatalog.length + index,
      `${catalogSoundTitle(url)} ${index + 1}`
    );
  });

  return items;
}

/** Collapsed details preview: personal recordings alongside one call and one song. */
export function selectBirdSoundPreviewItems(
  items: BirdSoundListItem[],
  catalogLimit = 2
): BirdSoundListItem[] {
  const userItems = items.filter((item) => item.isUserRecording);
  const catalogItems = items.filter((item) => !item.isUserRecording);
  const firstCall = catalogItems.find((item) => isBirdCallUrl(item.url));
  const firstSong = catalogItems.find((item) => isBirdSongUrl(item.url));
  const catalogPreview: BirdSoundListItem[] = [];

  if (firstCall) catalogPreview.push(firstCall);
  if (firstSong) catalogPreview.push(firstSong);
  for (const item of catalogItems) {
    if (catalogPreview.length >= catalogLimit) break;
    if (!catalogPreview.includes(item)) catalogPreview.push(item);
  }

  return [...userItems, ...catalogPreview.slice(0, catalogLimit)];
}
