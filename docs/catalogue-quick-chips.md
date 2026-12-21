# Birdzy catalogue — quick chips / tags

Reviewed: 2026-12-18. Evidence: current local source (`CatalogueScreen`, `birds.config`, `birdApiMappers`, `birdFilterDefaults`, collection rename/delete). Live backend enum lists can differ from the static fallbacks below; confirm against `GET /core/archetypes/filteritems` on the deployed Bird API when product needs the authoritative value set.

## What “quick chips” means on Catalogue

There are **two** chip rows on Catalogue. They are not the same thing.

| Row | When shown | What it is | Editable by user? |
|-----|------------|------------|-------------------|
| **Category tabs** (quick chips) | Always, until a filter sheet selection is active | Fixed horizontal tabs: All, Near you, Raptors, … | No — labels/order are app config |
| **Active filter chips** | Only after the user picks values in the filter sheet | One chip per selected filter value, with ✕ to clear | User can remove a value (not rename) |

Source UI: [src/features/catalogue/screens/CatalogueScreen.tsx](../src/features/catalogue/screens/CatalogueScreen.tsx).

---

## 1. Category tabs (the meeting “quick chips”)

### Where the labels come from

**Hardcoded in the app**, not from the API.

Config: [src/config/birds.config.ts](../src/config/birds.config.ts) → `catalogue.categories`.

| UI label (base) | Tab `value` | Count source (`GET /core/archetypes/stats`) |
|-----------------|-------------|---------------------------------------------|
| All | `All` | `all` |
| Near you | `Near you` | *(no stats count — location / step-by-step path)* |
| Raptors | `Raptors` | `raptors` |
| Songbirds | `Songbirds` | `songbirds` |
| Water birds | `Water birds` | `waterBirds` |
| Threatened | `Threatened` | `threatened` |
| Soaring | `Soaring` | `soaring` |

Counts are loaded once via `archetypeService.getArchetypeStats()` and painted as `Label (N)`. Example shape from API docs:

```json
{
  "all": 11185,
  "raptors": 324,
  "songbirds": 6541,
  "waterBirds": 1109,
  "threatened": 1075,
  "soaring": 213
}
```

### What each tab actually queries

Tab → filter body for `POST /core/archetypes/fetchAll` is mapped in [src/utils/birdApiMappers.ts](../src/utils/birdApiMappers.ts) → `getBirdCatalogueTabFilters`:

| Tab | Request filter body |
|-----|---------------------|
| All | `{}` (unfiltered list) |
| Near you | `{}` + separate Near You / location discovery path (not these trait filters) |
| Raptors | `{ birdType: ["Raptor"] }` |
| Songbirds | `{ birdType: ["Songbird"] }` |
| Water birds | `{ birdType: ["Waterfowl", "Shorebird", "Seabird", "Wading Bird"] }` |
| Threatened | `{ conservationStatus: ["Near Threatened", "Vulnerable", "Endangered", "Critically Endangered", "Threatened", "ESA"] }` |
| Soaring | `{ flightPattern: ["Soaring"] }` |

**Product note:** these **values** are what the client sends. They must match backend archetype enums. Static UI fallbacks elsewhere use different casing/keys (e.g. `raptor` vs `Raptor`) — live `filteritems` / fetchAll enums are the source of truth for filter-sheet values.

### Rename / delete for category tabs?

**No.** There is no product or API path to rename or delete catalogue category chips. Changing them requires a **code/config change** (`birds.config` + `getBirdCatalogueTabFilters` + stats mapping) and usually a backend stats/filter alignment.

---

## 2. Active filter chips (after Filter sheet)

### Where the tags / values come from

**Live:** `GET /core/archetypes/filteritems` via `archetypeService.getFilterItems()`.

Default field flags requested by the client ([src/constants/birdFilterDefaults.ts](../src/constants/birdFilterDefaults.ts)):

| API field key | UI label ([mushroomOptions / birdOptions](../src/constants/mushroomOptions.ts)) |
|---------------|--------------------------------------------------------------------------------|
| `birdType` | Bird Type |
| `habitat` | Habitat |
| `conservationStatus` | Conservation Status |
| `flightPattern` | Flight Pattern |
| `flightAltitude` | Flight Altitude |
| `diet` | Diet |
| `lifeExpectancyInWild` | Life Expectancy |
| `customLocation` | Location |
| `birdWatchingTips.bestTime` | Best Time to Watch |
| `birdWatchingTips.preferredLocations` | Preferred Locations |
| `scientificClassification.kingdom` | Kingdom |
| `scientificClassification.class` | Class |
| `scientificClassification.order` | Order |
| `scientificClassification.family` | Family |

The **option values inside each field** are whatever the Bird API returns for that key (distinct values across archetypes). Do not treat the static fallbacks below as the live list.

### Static fallbacks (offline / empty API only)

From [src/constants/filterOptions.ts](../src/constants/filterOptions.ts) + labels in [mushroomOptions.ts](../src/constants/mushroomOptions.ts):

**Bird Type** — `raptor`, `songbird`, `waterbird`, `shorebird`, `seabird`, `gamebird`, `owl`, `hummingbird`

**Conservation Status** — `least_concern`, `near_threatened`, `vulnerable`, `endangered`, `critically_endangered`, `extinct_in_the_wild`, `extinct`, `data_deficient`

**Flight Pattern** — `direct`, `undulating`, `soaring`, `hovering`, `flapping`

**Flight Altitude** — `ground`, `low`, `canopy`, `high`

**Diet** — `insects`, `seeds`, `nectar`, `fish`, `small_mammals`, `fruit`, `carrion`, `omnivore`

**Habitat** — `forest`, `wetland`, `grassland`, `desert`, `urban`, `coastal`, `mountain`, `open_water`, `shrubland`

**Size** (static map only) — `sparrow`, `robin`, `crow`, `goose`, `eagle`

### Clearing a filter chip

Each active chip has ✕ → removes that one value from local `FilterState` and reloads the list. That is **clear selection**, not deleting a tag from the catalogue taxonomy.

### Rename / delete for filter taxonomy?

**No client feature** to rename or delete global filter tags. Taxonomy is owned by the **Bird backend** (archetype field enums + `filteritems`). App only selects/clears values.

Unused / legacy config still present in `birds.config.catalogue.filters` (`Common`, `Rare`, `Migratory`, …) — **not** what drives the live FilterModal chip values.

---

## 3. Collections — rename / delete (related ask)

If the meeting question was about **user collections** (folders), not catalogue chips:

| Action | Available? | Rules |
|--------|------------|--------|
| **Rename** | Yes | Custom collections only — [RenameCollectionBottomSheet](../src/features/collection/components/RenameCollectionBottomSheet.tsx) → `PATCH /core/collections/update/:id` |
| **Delete** | Yes | Custom collections only — [DeleteCollectionConfirmation](../src/components/DeleteCollectionConfirmation.tsx) → `DELETE /core/collections/delete/:id` |
| System folders | No | Names in `SYSTEM_COLLECTION_NAMES`: **Identified**, **Wishlist**, **Owned**. UI also treats Near You as a virtual entry. `canRenameCollection` / `canDeleteCollection` require a Mongo-style id and a non-system name ([CollectionDetailsScreen](../src/features/collection/screens/CollectionDetailsScreen.tsx)). |

Catalogue category chips are **not** collections; they cannot be renamed/deleted from the Collection menu.

---

## 4. Quick source map

```
Catalogue category tabs
  labels  → birds.config.ts (catalogue.categories)
  counts  → GET /core/archetypes/stats
  filters → getBirdCatalogueTabFilters() → POST /core/archetypes/fetchAll

Filter sheet + active chips
  fields  → birdFilterDefaults.ts (query flags)
  values  → GET /core/archetypes/filteritems  (live)
  fallback→ filterOptions.ts / mushroomOptions.ts (static only)
  remove  → local FilterState only

Collection rename/delete
  → PATCH/DELETE /core/collections/* (custom folders only)
```

---

## Open / verify on device

- [ ] Owner unassigned: paste a live `filteritems` payload into this doc (or ticket) so product has the authoritative enum list, including casing vs tab body values (`Raptor` vs `raptor`, flight patterns such as `Mixed`).
- [ ] Confirm Water birds / Threatened tab counts match product intent vs the multi-value filter bodies above.
