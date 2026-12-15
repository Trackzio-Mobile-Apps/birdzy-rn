jest.mock("../../src/lib/repositories/mushrooms.repository", () => ({
  mushroomsRepository: {
    getMushrooms: jest.fn(),
    searchMushrooms: jest.fn(),
    getMushroomDetail: jest.fn(),
    toggleFavorite: jest.fn(),
    addToCollection: jest.fn(),
    removeFromCollection: jest.fn(),
  },
}));
jest.mock("../../src/services/analytics/analytics.service", () => ({
  analyticsService: { logEvent: jest.fn() },
}));
import { mushroomsRepository as repository } from "../../src/lib/repositories/mushrooms.repository";
import { useBirdsStore } from "../../src/features/catalogue/birds.store";
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
const page = (id: string) =>
  ({
    data: [{ archetypeId: id, isWishlisted: false }],
    pagination: { pageNo: 0, totalCount: 1 },
  } as any);
beforeEach(() => {
  jest.resetAllMocks();
  useBirdsStore.getState().reset();
});
test.each(["fetchMushrooms", "searchMushrooms"] as const)(
  "%s cannot repopulate a reset session",
  async (method) => {
    const pending = deferred<any>();
    jest
      .mocked(
        method === "fetchMushrooms"
          ? repository.getMushrooms
          : repository.searchMushrooms
      )
      .mockReturnValueOnce(pending.promise);
    const request =
      method === "fetchMushrooms"
        ? useBirdsStore.getState().fetchMushrooms()
        : useBirdsStore.getState().searchMushrooms("robin");
    useBirdsStore.getState().reset();
    pending.resolve(page("old-account"));
    await request;
    expect(useBirdsStore.getState().mushrooms).toEqual([]);
  }
);
test("newer searches win even when older requests finish last", async () => {
  const old = deferred<any>();
  jest
    .mocked(repository.searchMushrooms)
    .mockReturnValueOnce(old.promise)
    .mockResolvedValueOnce(page("new"));
  const first = useBirdsStore.getState().searchMushrooms("old");
  await useBirdsStore.getState().searchMushrooms("new");
  old.resolve(page("old"));
  await first;
  expect(useBirdsStore.getState().mushrooms[0].archetypeId).toBe("new");
});
test.each([false, true])(
  "failed wishlist A preserves successful B (throws=%s)",
  async (throws) => {
    const pending = deferred<boolean>();
    jest
      .mocked(repository.toggleFavorite)
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce(true);
    const first = useBirdsStore.getState().toggleFavorite("a");
    await useBirdsStore.getState().toggleFavorite("b");
    if (throws) pending.reject(new Error("failed"));
    else pending.resolve(false);
    await first;
    expect(useBirdsStore.getState().favorites).toEqual(["b"]);
  }
);
test("old wishlist failures cannot restore state after reset", async () => {
  const pending = deferred<boolean>();
  jest.mocked(repository.toggleFavorite).mockReturnValueOnce(pending.promise);
  useBirdsStore.getState().addFavorite("previous");
  const first = useBirdsStore.getState().toggleFavorite("a");
  useBirdsStore.getState().reset();
  pending.reject(new Error("old account"));
  await first;
  expect(useBirdsStore.getState().favorites).toEqual([]);
  expect(useBirdsStore.getState().lastFavoriteError).toBeNull();
});
test("duplicate taps share one outstanding mutation and do not invert the optimistic state", async () => {
  const pending = deferred<boolean>();
  jest.mocked(repository.toggleFavorite).mockReturnValueOnce(pending.promise);
  const first = useBirdsStore.getState().toggleFavorite("a");
  expect(await useBirdsStore.getState().toggleFavorite("a")).toBeNull();
  expect(repository.toggleFavorite).toHaveBeenCalledTimes(1);
  pending.resolve(true);
  await first;
  expect(useBirdsStore.getState().favorites).toEqual(["a"]);
});
test("details arriving after reset are discarded", async () => {
  const pending = deferred<any>();
  jest
    .mocked(repository.getMushroomDetail)
    .mockReturnValueOnce(pending.promise);
  const request = useBirdsStore.getState().fetchMushroomDetail("a");
  useBirdsStore.getState().reset();
  pending.resolve({ archetypeId: "a" });
  await request;
  expect(useBirdsStore.getState().selectedMushroom).toBeNull();
});
