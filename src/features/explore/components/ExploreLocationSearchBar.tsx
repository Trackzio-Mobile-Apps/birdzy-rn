import { EXPLORE_COPY } from "../content/explore.strings";
import { FONTS } from "../../../common/typography";
/** Location search with debouncing, provider pacing and cancelable requests. */

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  type ListRenderItemInfo,
  Keyboard,
  ActivityIndicator,
} from "react-native";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import { Text } from "../../../atoms";
import { useTheme, useIsDark } from "../../../hooks/useTheme";
import { Radius } from "../../../design";
import { spacing } from "../../../design-system/spacing";
import {
  ExploreLocationSearchIcon,
  ExploreLocationSearchIconDark,
  ExploreSearchTargetIcon,
  ExploreSearchTargetIconDark,
} from "../assets";
import type { GeocodingSearchResult } from "@/features/explore/utils/geocodingApi";
import { useLocationSuggestions } from "@/features/explore/hooks/useLocationSuggestions";

const MIN_QUERY_LENGTH = 3;

export type ExploreSelectedLocation = {
  latitude: number;
  longitude: number;
  label: string;
};

type Props = {
  onSelectLocation: (location: ExploreSelectedLocation) => void;
  locationLabel?: string;
  onBeginEditing?: () => void;
  /** Right-hand target icon (Figma): re-locate to the device position. */
  onUseCurrentLocation?: () => void;
  active?: boolean;
  draft?: {
    value: string;
    setValue: React.Dispatch<React.SetStateAction<string>>;
  };
};

export const ExploreLocationSearchBar: React.FC<Props> = ({
  onSelectLocation,
  onBeginEditing,
  locationLabel = "",
  onUseCurrentLocation,
  active = true,
  draft,
}) => {
  const theme = useTheme();
  const isDark = useIsDark();
  const [localQuery, setLocalQuery] = useState("");
  const query = draft?.value ?? localQuery;
  const setQuery = draft?.setValue ?? setLocalQuery;
  const sharedDraft = !!draft;
  const focused = useRef(false);
  const dirty = useRef(false);
  const previousLabel = useRef(locationLabel);
  const firstLabel = useRef(true);
  const visibility = useRef(active);
  visibility.current = active;
  const queryRef = useRef(query);
  queryRef.current = query;
  const [isFocused, setIsFocused] = useState(false);
  const [selectedLabel, setSelectedLabel] = useState(locationLabel);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { suggestions, isLoading, error, cancel } = useLocationSuggestions(
    query,
    active && isFocused && query !== selectedLabel
  );
  useEffect(() => {
    cancel();
    const changed = previousLabel.current !== locationLabel;
    if (
      visibility.current &&
      !focused.current &&
      !dirty.current &&
      (!sharedDraft || changed || (firstLabel.current && !queryRef.current))
    )
      setQuery(locationLabel);
    setSelectedLabel(locationLabel);
    previousLabel.current = locationLabel;
    firstLabel.current = false;
  }, [locationLabel, cancel, setQuery, sharedDraft]);
  useEffect(() => {
    if (active) return;
    cancel();
    if (blurTimer.current) clearTimeout(blurTimer.current);
    focused.current = false;
    setIsFocused(false);
  }, [active, cancel]);
  useEffect(
    () => () => {
      if (blurTimer.current) clearTimeout(blurTimer.current);
    },
    []
  );

  const handleSelect = useCallback(
    (item: GeocodingSearchResult) => {
      if (!visibility.current) return;
      dirty.current = false;
      if (blurTimer.current) clearTimeout(blurTimer.current);
      cancel();
      Keyboard.dismiss();
      setQuery(item.name);
      setSelectedLabel(item.name);
      // Dismissing the keyboard can schedule onBlur with the previous label.
      if (blurTimer.current) clearTimeout(blurTimer.current);
      focused.current = false;
      setIsFocused(false);
      onSelectLocation({
        latitude: item.location.latitude,
        longitude: item.location.longitude,
        label: item.name,
      });
    },
    [onSelectLocation, cancel, setQuery]
  );

  const handleClear = useCallback(() => {
    cancel();
    dirty.current = true;
    setQuery("");
    setSelectedLabel("");
    if (blurTimer.current) clearTimeout(blurTimer.current);
    focused.current = false;
    setIsFocused(false);
    Keyboard.dismiss();
  }, [cancel, setQuery]);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<GeocodingSearchResult>) => (
      <TouchableOpacity
        style={[styles.item, { borderBottomColor: theme.colors.border0 }]}
        accessibilityRole="button"
        accessibilityLabel={`Select ${item.name}`}
        onPress={() => handleSelect(item)}
        activeOpacity={0.7}
      >
        <Text
          variant="body"
          size="medium"
          numberOfLines={1}
          style={{ color: theme.colors.textPrimary }}
        >
          {item.name}
        </Text>
      </TouchableOpacity>
    ),
    [handleSelect, theme.colors]
  );

  const showDropdown =
    active &&
    isFocused &&
    query !== selectedLabel &&
    query.trim().length >= MIN_QUERY_LENGTH;

  return (
    <View style={styles.wrap}>
      <View
        style={[
          styles.inputRow,
          {
            // Figma: Textfield Surface/Secondary + Border-0 (dark #091421 / #333).
            backgroundColor: isDark ? "#091421" : theme.colors.surfacePrimary,
            borderColor: theme.colors.border0,
          },
        ]}
      >
        {isDark ? (
          <ExploreLocationSearchIconDark width={24} height={24} />
        ) : (
          <ExploreLocationSearchIcon width={24} height={24} />
        )}
        <TextInput
          style={[styles.input, { color: theme.colors.textPrimary }]}
          placeholder={EXPLORE_COPY.enterLocation}
          placeholderTextColor={theme.colors.textTertiary}
          value={query}
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          accessibilityLabel={EXPLORE_COPY.searchLocation}
          onChangeText={(value) => {
            if (blurTimer.current) clearTimeout(blurTimer.current);
            dirty.current = true;
            cancel();
            // The field stays an editor: the current place remains until the
            // user changes it or taps ✕.
            setQuery(value);
          }}
          onFocus={() => {
            if (blurTimer.current) clearTimeout(blurTimer.current);
            focused.current = true;
            onBeginEditing?.();
            setIsFocused(true);
            // Keep the current label visible, with ✕, until the user edits.
          }}
          onBlur={() => {
            blurTimer.current = setTimeout(() => {
              focused.current = false;
              setIsFocused(false);
              // Keep the draft through keyboard/navigation interruptions.
            }, 150);
          }}
        />
        {isFocused ? (
          // Focused search shows ✕; tap clears text and dismisses the field.
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={EXPLORE_COPY.clearSearch}
            onPress={handleClear}
            hitSlop={8}
          >
            <MaterialIcons
              name="close"
              size={18}
              color={theme.colors.textTertiary}
            />
          </TouchableOpacity>
        ) : onUseCurrentLocation ? (
          // Figma 9376:267165 target-03 (24px): jump back to the device location.
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={EXPLORE_COPY.recenter}
            onPress={onUseCurrentLocation}
            hitSlop={8}
          >
            {isDark ? (
              <ExploreSearchTargetIconDark width={24} height={24} />
            ) : (
              <ExploreSearchTargetIcon width={24} height={24} />
            )}
          </TouchableOpacity>
        ) : null}
      </View>

      {showDropdown && (
        <View
          style={[
            styles.dropdown,
            {
              backgroundColor: theme.colors.surfacePrimary,
              borderColor: theme.colors.border0,
            },
          ]}
        >
          <FlatList
            data={suggestions}
            renderItem={renderItem}
            keyExtractor={(item) => item.placeId}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.empty}>
                {isLoading && (
                  <ActivityIndicator color={theme.colors.primary} />
                )}
                <Text
                  accessibilityLiveRegion="polite"
                  variant="body"
                  size="small"
                  style={{ color: theme.colors.textTertiary }}
                >
                  {isLoading
                    ? EXPLORE_COPY.searching
                    : error ?? EXPLORE_COPY.noMatches}
                </Text>
              </View>
            }
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
  },
  // Figma Search Bar: 48 high, px16/py12, gap 12, Body/16 Regular.
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: Radius.full ?? 999,
    paddingHorizontal: spacing[4],
    height: 48,
  },
  input: {
    flex: 1,
    fontFamily: FONTS.regular,
    fontSize: 16,
    letterSpacing: -0.16,
    paddingVertical: 0,
  },
  // Overlays the map below instead of pushing the layout down.
  dropdown: {
    position: "absolute",
    top: 56,
    left: 0,
    right: 0,
    zIndex: 20,
    elevation: 20,
    maxHeight: 160,
    borderWidth: 1,
    borderRadius: Radius.md,
    overflow: "hidden",
  },
  item: {
    paddingVertical: 12,
    paddingHorizontal: spacing[4],
    borderBottomWidth: 1,
  },
  empty: {
    padding: spacing[4],
    alignItems: "center",
  },
});
