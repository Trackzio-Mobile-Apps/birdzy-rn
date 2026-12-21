# Feed Feature - Dynamic & Reusable

This feed feature is designed to be **completely dynamic and reusable**. All text content, images, and configurations come from external configuration files.

## Architecture

### Configuration System

All app-specific content is defined in configuration files:

```
src/features/feed/config/
├── feedConfig.types.ts    # TypeScript interfaces
├── plantsConfig.ts        # Plants app configuration
└── index.ts              # Exports
```

### Common Styles

All shared styles are extracted to:

```
src/features/feed/styles/
└── commonStyles.ts       # Reusable StyleSheet
```

### Components

All components accept `config` prop for dynamic content:

- `FeedScreen` - Main feed screen
- `CreatePostScreen` - Create post screen
- `CommunityRulesModal` - Community rules modal

## Usage Examples

### Plants App

```tsx
import { FeedScreen } from "./screens/FeedScreen";
import { plantsFeedConfig } from "./config";
// Mock posts - replace with API data when available
const MOCK_POSTS: any[] = [];

<FeedScreen
  config={plantsFeedConfig}
  posts={MOCK_POSTS}
  onPostPress={(postId) => navigation.navigate("PostDetails", { postId })}
/>;
```

### Create Post Screen

```tsx
import { CreatePostScreen } from "./screens/CreatePostScreen";
import { plantsFeedConfig } from "./config";

<CreatePostScreen
  config={plantsFeedConfig}
  userName="Alex Pham"
  onPost={(postData) => {
    // Handle post creation
    console.log(postData);
  }}
/>;
```

### Community Rules Modal

```tsx
import { CommunityRulesModal } from "./components/CommunityRulesModal";
import { plantsFeedConfig } from "./config";

<CommunityRulesModal
  visible={showRules}
  config={plantsFeedConfig}
  onAgree={() => setShowRules(false)}
  onClose={() => setShowRules(false)}
/>;
```

## Creating a New App Configuration

1. Create a new config file (e.g., `petsConfig.ts`):

```tsx
import { FeedConfig } from "./feedConfig.types";

export const petsFeedConfig: FeedConfig = {
  screenTitle: "Pet Feed",
  createPostTitle: "Create post",
  tabs: {
    all: "All",
    mine: "My posts",
  },
  emptyStates: {
    noPosts: {
      title: "No posts available",
      subtitle: "Be the first to share your pet!",
    },
    noMyPosts: {
      title: "You haven't posted anything yet",
      subtitle: "Start sharing your pet journey!",
    },
  },
  createPost: {
    titlePlaceholder: "Add Title (Optional)",
    contentPlaceholder: "Write about your pet...",
    helperText: (userName) => `What would you like to share, ${userName}?`,
    imagePlaceholder: "Tap to add photo",
    imageSelectedText: "Image selected",
    cropButtonText: "Crop",
    postButtonText: "Post",
  },
  postCard: {
    itemNameLabel: "Pet Name",
    actions: {
      like: "Like",
      comment: "Comment",
      share: "Share",
    },
  },
  communityRules: {
    title: "Community Rules",
    lastUpdated: "21/8/2025",
    agreeButtonText: "I agree",
    rules: [
      {
        title: "Be Respectful",
        text: "Be kind to all pets and pet owners.",
      },
      // ... more rules
    ],
  },
};
```

2. Export it from `config/index.ts`:

```tsx
export { petsFeedConfig } from "./petsConfig";
```

3. Use it in your app:

```tsx
<FeedScreen config={petsFeedConfig} posts={petPosts} />
```

## Data Structure

The `Post` interface is generic and works for any app type:

```tsx
interface Post {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  itemName?: string; // Generic: plantName, etc.
  title?: string;
  content?: string;
  image?: string;
  caption?: string;
  likes: number;
  comments: number;
  shares?: number;
  timestamp: string;
  isMyPost: boolean;
}
```

## Benefits

✅ **Reusable** - Works for any app type (plants, etc.)
✅ **Maintainable** - All content in one place (config files)
✅ **Type-safe** - Full TypeScript support
✅ **Consistent** - Shared styles ensure UI consistency
✅ **Flexible** - Easy to customize for different apps
✅ **Testable** - Easy to test with different configurations


## Birdzy dark appearance — 20 November 2026

The current Birdzy flow uses configured feed/community content and API post imagery. Dark feed fill, cards, post details, create-post and Community Rules surfaces use the shared `#091B21` palette; the supplied header image remains visible. Selected feed tabs and the Create label use the dark teal token. Community Rules delegates to AppSheet, with a themed header, scrollable configured rules and the existing agree/close actions. Light styling is retained. See `docs/handover/QA_AND_OPERATIONS.md` for the pending dark/light device acceptance sweep; earlier generic Plants examples above are not Birdzy runtime verification.


### Post-details comments — 20 November 2026

Dark post details follows Figma 9406:7143 spacing and compact comment/send/action controls. Expanded dark replies use a header row and separate body at the existing inset. Comment/reply More opens the shared CommentActionSheet with Reply and Copy text; no deletion/report endpoint is introduced. Settings → Previews → Bottom sheets exposes post/comment action sheets with local callbacks. Live content, avatar images, likes, share and comment/reply submission remain dynamic. Device acceptance is recorded in the handover QA guide.


## PRD app-side completion — 19 December 2026

Feed share attaches up to two actual cached image files using pinned `react-native-share` 12.2.0. Title/description and configured platform store links remain text items. Text-only posts use React Native Share. Download/prepare failures show an error; cancellation is not an error. Cache files remain available to receiving apps and expire after 24 hours on a subsequent share. Native binaries need rebuilding for the dependency; builds were stopped on user instruction.

Notifications group likes by post while retaining source IDs, unique actor count and all-member read state. Comments/follows stay separate. Owner comment/reply menus support edit/copy/delete; viewer menus support copy/report, with Reply retained. Edits prefill the form and retain drafts after error. Delete uses transactions, preserves other users' replies with a deleted-parent marker and clamps counters. Comment reports use the existing `reports` contract with target IDs and propagate write failure.

Owner edit/delete still requires deployed backend/Firebase identity authorization; client code does not relax rules. See [backend handoff](../../../docs/prd-backend-handoff-2026-12-19.md) and [coverage](../../../docs/prd-coverage-2026-12-19.md) for actual checks and remaining external acceptance.


## Firebase-owned comment writes — 19 December 2026

This supersedes the earlier owner-auth blocker: all comment/reply create, desired-like, edit, delete and report writes go through the Firebase HTTPS function in this repository. It validates existing app sessions via existing `/auth/me`, checks stored ownership and writes with Admin transactions. No new Bird API endpoint is needed. New nested rules deny direct SDK writes while listeners retain their existing document paths. App forms keep retry behavior, likes use confirmed state and duplicate same-target presses are blocked. See [Firebase configuration/test/rollout](../../../functions/README.md); deployment and live acceptance remain pending.
