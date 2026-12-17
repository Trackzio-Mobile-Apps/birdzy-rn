jest.mock("../../src/lib/firebase", () => ({
  isFirebaseInitialized: () => true,
}));
jest.mock("../../src/services/analytics/analytics.service", () => ({
  analyticsService: { logEvent: jest.fn() },
  EVENTS: {},
}));
import {
  feedService,
  FEED_COMMENTS_PAGE_SIZE,
  FEED_POSTS_PAGE_SIZE,
} from "../../src/services/firebase/feed.service";

afterEach(() => jest.restoreAllMocks());

function mockQuery() {
  const calls: Record<string, unknown[]> = {};
  let onSnapshot: (snap: unknown) => void = () => {};
  const query: any = {
    orderBy: (...a: unknown[]) => ((calls.orderBy = a), query),
    where: (...a: unknown[]) => ((calls.where = a), query),
    limit: (n: number) => ((calls.limit = [n]), query),
    limitToLast: (n: number) => ((calls.limitToLast = [n]), query),
    onSnapshot: (cb: (s: unknown) => void) => {
      onSnapshot = cb;
      return jest.fn();
    },
    collection: () => query,
    doc: () => query,
  };
  jest
    .spyOn(feedService as any, "getFirestore")
    .mockReturnValue({ collection: () => query });
  return { calls, emit: (s: unknown) => onSnapshot(s) };
}

it("loads the newest comments with limitToLast and maps replyCount", () => {
  const { calls, emit } = mockQuery();
  const cb = jest.fn();
  feedService.subscribeToComments("p1", "u1", cb);
  expect(calls.limitToLast).toEqual([FEED_COMMENTS_PAGE_SIZE]);
  expect(calls.limit).toBeUndefined();
  emit({
    docs: [
      {
        id: "c1",
        data: () => ({ content: "hi", likes: [], replyCount: 3, userId: "x" }),
      },
      { id: "c2", data: () => ({ content: "yo", likes: [], userId: "x" }) },
    ],
  });
  const rows = cb.mock.calls[0][0];
  expect(rows[0].replyCount).toBe(3);
  expect(rows[1].replyCount).toBe(0);
});

it("accepts a larger comment window", () => {
  const { calls } = mockQuery();
  feedService.subscribeToComments("p1", "u1", jest.fn(), 160);
  expect(calls.limitToLast).toEqual([160]);
});

it("uses the requested window for feed and my-posts listeners", () => {
  let m = mockQuery();
  feedService.subscribeToPosts(jest.fn(), "u1", undefined);
  expect(m.calls.limit).toEqual([FEED_POSTS_PAGE_SIZE]);
  m = mockQuery();
  feedService.subscribeToPosts(jest.fn(), "u1", undefined, 80);
  expect(m.calls.limit).toEqual([80]);
  m = mockQuery();
  feedService.subscribeToUserPosts("u1", jest.fn(), "u1", undefined, 120);
  expect(m.calls.limit).toEqual([120]);
});
