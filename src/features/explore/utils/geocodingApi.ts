/**
 * Explore geocoding: configured geocode.maps.co for forward/reverse lookup,
 * or Mapbox forward search when the separate geocoding key is absent.
 */

import {
  GEOCODING_API_BASE_URL,
  GEOCODING_API_KEY,
  MAPBOX_ACCESS_TOKEN,
} from "@/constants/env";
import { createRequestGate } from "./abortableRequest";
import { isValidCoordinate } from "./locationCoordinates";
import { logLocation, logLocationError } from "@/utils/locationDebug";

export interface GeocodingSearchResult {
  placeId: string;
  name: string;
  formattedAddress: string;
  location: {
    latitude: number;
    longitude: number;
  };
}

export interface GeocodeForwardResult {
  latitude: number;
  longitude: number;
  formattedAddress: string;
}

type NominatimAddress = {
  suburb?: string;
  neighbourhood?: string;
  city_district?: string;
  quarter?: string;
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  county?: string;
  state?: string;
  region?: string;
  country?: string;
};

type NominatimResult = {
  place_id?: number | string;
  lat?: string | number;
  lon?: string | number;
  display_name?: string;
  address?: NominatimAddress;
};

function hasGeocodingConfig(): boolean {
  return Boolean(GEOCODING_API_BASE_URL?.trim() && GEOCODING_API_KEY?.trim());
}

function buildGeocodingUrl(
  path: string,
  params: Record<string, string>
): string {
  const base = GEOCODING_API_BASE_URL.replace(/\/$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${base}${normalizedPath}`);

  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });
  url.searchParams.set("api_key", GEOCODING_API_KEY);
  url.searchParams.set("format", "json");

  return url.toString();
}

const requestGeocoding = createRequestGate(500);
const searchCache = new Map<
  string,
  { at: number; results: GeocodingSearchResult[] }
>();

async function fetchNominatim(
  url: string,
  signal?: AbortSignal,
  useMapbox = false
): Promise<unknown> {
  return requestGeocoding(async () => {
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) controller.abort();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 12000);
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          ...(!useMapbox
            ? { Authorization: `Bearer ${GEOCODING_API_KEY}` }
            : {}),
        },
      });
      if (!response.ok) {
        const error = new Error(
          response.status === 429 || response.status === 503
            ? "Location search is busy. Please try again shortly."
            : "Unable to search locations. Please try again."
        );
        Object.assign(error, {
          response: {
            status: response.status,
            headers: { "retry-after": response.headers.get("retry-after") },
          },
        });
        throw error;
      }
      return await response.json();
    } catch (error) {
      if (timedOut)
        throw new Error("Location search timed out. Please try again.");
      throw error;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
    }
  }, signal);
}

function parseCoordinate(value: string | number | undefined): number | null {
  if (value == null) return null;
  const parsed = typeof value === "number" ? value : Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function joinPlaceParts(parts: Array<string | undefined>): string {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of parts) {
    const value = part?.trim();
    if (!value) continue;
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(value);
  }
  return unique.join(", ");
}

export function formatGeocodingLabel(
  address?: NominatimAddress,
  displayName?: string
): string {
  if (address) {
    const area =
      address.suburb ||
      address.neighbourhood ||
      address.city_district ||
      address.quarter;
    const city =
      address.city ||
      address.town ||
      address.village ||
      address.municipality ||
      address.county;
    const region = address.state || address.region;
    const country = address.country;
    const place = joinPlaceParts([area, city, region]);
    if (place) return place;
    if (city && country) return `${city}, ${country}`;
    if (region && country) return `${region}, ${country}`;
    if (city) return city;
    if (region) return region;
    if (country) return country;
  }

  if (displayName?.trim()) {
    const parts = displayName
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length >= 3) return parts.slice(0, 3).join(", ");
    if (parts.length >= 2) return `${parts[0]}, ${parts[1]}`;
    return parts[0] ?? displayName.trim();
  }

  return "";
}

function mapNominatimResult(
  result: NominatimResult
): GeocodingSearchResult | null {
  const latitude = parseCoordinate(result.lat);
  const longitude = parseCoordinate(result.lon);
  if (
    latitude == null ||
    longitude == null ||
    !isValidCoordinate(latitude, longitude)
  )
    return null;

  const formattedAddress = result.display_name?.trim() || "";
  const name =
    formatGeocodingLabel(result.address, formattedAddress) || formattedAddress;
  if (!name) return null;

  return {
    placeId: String(result.place_id ?? `${latitude},${longitude}`),
    name,
    formattedAddress: formattedAddress || name,
    location: { latitude, longitude },
  };
}

/** Reverse geocode GPS coordinates to a short place label. */
export async function reverseGeocodeAddress(
  latitude: number,
  longitude: number
): Promise<string> {
  if (!hasGeocodingConfig()) {
    // Same provider rule as forward search: Mapbox when geocode.maps.co isn't configured.
    if (MAPBOX_ACCESS_TOKEN?.trim()) {
      try {
        const label = await reverseMapboxCity(latitude, longitude);
        logLocation("reverseGeocode (mapbox): response", {
          label: label || "(empty)",
        });
        return label;
      } catch (error) {
        logLocationError("reverseGeocode (mapbox): failed", error);
        return "";
      }
    }
    logLocation("reverseGeocode: skipped — geocoding env not configured");
    return "";
  }

  try {
    const url = buildGeocodingUrl("/reverse", {
      lat: String(latitude),
      lon: String(longitude),
      addressdetails: "1",
    });
    logLocation("reverseGeocode: request", { latitude, longitude });
    const data = (await fetchNominatim(url)) as
      | NominatimResult
      | NominatimResult[];
    const result = Array.isArray(data) ? data[0] : data;
    const label =
      formatGeocodingLabel(result?.address, result?.display_name) ||
      result?.display_name?.trim() ||
      "";
    if (label) {
      logLocation("reverseGeocode: response", { label });
      return label;
    }
  } catch (error) {
    logLocationError("reverseGeocode: failed", error);
  }

  if (MAPBOX_ACCESS_TOKEN?.trim()) {
    try {
      const fallback = await reverseMapboxCity(latitude, longitude);
      logLocation("reverseGeocode (mapbox fallback): response", {
        label: fallback || "(empty)",
      });
      return fallback;
    } catch (error) {
      logLocationError("reverseGeocode (mapbox fallback): failed", error);
    }
  }
  return "";
}

/** Forward geocode search suggestions while typing. */
export async function searchAddressSuggestions(
  query: string,
  options: { signal?: AbortSignal; throwOnError?: boolean } = {}
): Promise<GeocodingSearchResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];
  if (!hasGeocodingConfig() && MAPBOX_ACCESS_TOKEN?.trim()) {
    try {
      return await searchMapbox(trimmed, options.signal);
    } catch (error) {
      if (options.throwOnError || options.signal?.aborted) throw error;
      return [];
    }
  }
  if (!hasGeocodingConfig()) {
    if (options.throwOnError)
      throw new Error(
        "Location search is unavailable. Please try again later."
      );
    return [];
  }
  const cacheKey = trimmed.toLocaleLowerCase();
  const cached = searchCache.get(cacheKey);
  if (cached) {
    searchCache.delete(cacheKey);
    if (Date.now() - cached.at < 60000) {
      searchCache.set(cacheKey, cached);
      return cached.results;
    }
  }

  try {
    const url = buildGeocodingUrl("/search", {
      q: trimmed,
      limit: "8",
      addressdetails: "1",
    });
    logLocation("geocode search: request", { query: trimmed });
    const data = (await fetchNominatim(
      url,
      options.signal
    )) as NominatimResult[];
    if (!Array.isArray(data)) return [];

    const results = data
      .map(mapNominatimResult)
      .filter((item): item is GeocodingSearchResult => item != null);
    if (searchCache.size >= 50)
      searchCache.delete(searchCache.keys().next().value!);
    searchCache.set(cacheKey, { at: Date.now(), results });
    return results;
  } catch (error) {
    if (options.throwOnError || options.signal?.aborted) throw error;
    logLocationError("geocode search: failed", error);
    return [];
  }
}

/** Forward geocode a free-form address to coordinates. */
export async function geocodeAddress(
  query: string,
  signal?: AbortSignal
): Promise<GeocodeForwardResult> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new Error("Address query is empty");
  }

  const results = await searchAddressSuggestions(trimmed, {
    signal,
    throwOnError: true,
  });
  const first = results[0];
  if (!first) {
    throw new Error("No geocoding results");
  }

  return {
    latitude: first.location.latitude,
    longitude: first.location.longitude,
    formattedAddress: first.formattedAddress || first.name,
  };
}

/** Temporary Mapbox suggestions are used in-session only, never cached. */

type MapboxContextName = { name?: string };
type MapboxPlaceProperties = {
  name?: string;
  feature_type?: string;
  full_address?: string;
  place_formatted?: string;
  context?: {
    address?: MapboxContextName;
    street?: MapboxContextName;
    neighborhood?: MapboxContextName;
    locality?: MapboxContextName;
    district?: MapboxContextName;
    place?: MapboxContextName;
    region?: MapboxContextName;
  };
};

/** Finest place first, so a neighborhood wins over the city that contains it. */
const MAPBOX_TYPE_RANK = [
  "address",
  "street",
  "neighborhood",
  "locality",
  "district",
  "postcode",
  "place",
  "region",
  "country",
] as const;

const MAPBOX_AREA_TYPES =
  "address,street,neighborhood,locality,district,postcode,place,region";

function mapboxTypeRank(type?: string): number {
  const index = MAPBOX_TYPE_RANK.indexOf(
    type as (typeof MAPBOX_TYPE_RANK)[number]
  );
  return index === -1 ? MAPBOX_TYPE_RANK.length : index;
}

/** "Area, City, Region", keeping a city when the point has no finer area. */
export function formatMapboxPlaceLabel(
  properties?: MapboxPlaceProperties
): string {
  if (!properties) return "";
  const context = properties.context ?? {};
  const type = properties.feature_type;
  const named = (value?: MapboxContextName) => value?.name?.trim();
  const area =
    named(context.neighborhood) ||
    named(context.locality) ||
    named(context.district) ||
    named(context.address) ||
    named(context.street) ||
    (type &&
    type !== "place" &&
    type !== "region" &&
    type !== "country" &&
    type !== "postcode"
      ? properties.name?.trim()
      : undefined);
  const city =
    named(context.place) ||
    (type === "place" ? properties.name?.trim() : undefined);
  const region =
    named(context.region) ||
    (type === "region" ? properties.name?.trim() : undefined);
  return (
    joinPlaceParts([area, city, region]) ||
    properties.full_address?.trim() ||
    [properties.name, properties.place_formatted].filter(Boolean).join(", ") ||
    properties.name?.trim() ||
    ""
  );
}

function finestMapboxFeature(
  features: Array<{ properties?: MapboxPlaceProperties }> | undefined
): MapboxPlaceProperties | undefined {
  return [...(features ?? [])].sort(
    (left, right) =>
      mapboxTypeRank(left.properties?.feature_type) -
      mapboxTypeRank(right.properties?.feature_type)
  )[0]?.properties;
}

/**
 * Mapbox Geocoding v6 reverse lookup → "Area, City, Region"
 * (e.g. "Indiranagar, Bengaluru, Karnataka"). Several results are read so a
 * neighborhood is not dropped when the city is the first hit. Falls back to
 * the feature name otherwise.
 */
async function reverseMapboxCity(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<string> {
  if (!isValidCoordinate(latitude, longitude)) return "";
  const url = new URL("https://api.mapbox.com/search/geocode/v6/reverse");
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("types", MAPBOX_AREA_TYPES);
  url.searchParams.set("limit", "5");
  url.searchParams.set("access_token", MAPBOX_ACCESS_TOKEN.trim());
  const data = (await fetchNominatim(url.toString(), signal, true)) as {
    features?: Array<{ properties?: MapboxPlaceProperties }>;
  };
  return formatMapboxPlaceLabel(finestMapboxFeature(data?.features));
}

async function searchMapbox(
  query: string,
  signal?: AbortSignal
): Promise<GeocodingSearchResult[]> {
  const url = new URL("https://api.mapbox.com/search/geocode/v6/forward");
  url.searchParams.set("q", query);
  url.searchParams.set("access_token", MAPBOX_ACCESS_TOKEN.trim());
  url.searchParams.set("limit", "8");
  url.searchParams.set("autocomplete", "true");
  url.searchParams.set("types", MAPBOX_AREA_TYPES);
  const data = (await fetchNominatim(url.toString(), signal, true)) as {
    features?: Array<{
      id?: string;
      geometry?: { coordinates?: number[] };
      properties?: MapboxPlaceProperties & { mapbox_id?: string };
    }>;
  };
  if (!Array.isArray(data?.features))
    throw new Error("Unable to search locations. Please try again.");
  return data.features.flatMap((feature) => {
    const coordinates = feature.geometry?.coordinates;
    const longitude = coordinates?.[0];
    const latitude = coordinates?.[1];
    const properties = feature.properties;
    const label = formatMapboxPlaceLabel(properties);
    if (
      typeof latitude !== "number" ||
      typeof longitude !== "number" ||
      !isValidCoordinate(latitude, longitude) ||
      !label
    )
      return [];
    return [
      {
        placeId:
          properties?.mapbox_id || feature.id || `${latitude},${longitude}`,
        name: label,
        formattedAddress: label,
        location: { latitude, longitude },
      },
    ];
  });
}

/** Existing provider cache only; temporary Mapbox responses are never added here. */
export function getCachedAddressSuggestions(
  query: string
): GeocodingSearchResult[] | undefined {
  const key = query.trim().toLocaleLowerCase();
  const entry = searchCache.get(key);
  if (!entry || Date.now() - entry.at >= 60000) return;
  searchCache.delete(key);
  searchCache.set(key, entry);
  return entry.results;
}
