import { DestinationSaveSession } from "../../src/features/collection/destinationSaveSession";

test("retry resumes failed destinations without duplicating the completed specimen", async () => {
  const session = new DestinationSaveSession();
  const create = jest
    .fn()
    .mockResolvedValueOnce("specimen1")
    .mockRejectedValueOnce(new Error("offline"));
  const progress = jest.fn();
  await expect(
    session.save(["identified", "wishlist", "custom"], create, progress)
  ).rejects.toThrow("offline");
  expect(session.completedIds).toEqual(["identified"]);
  create.mockResolvedValueOnce("specimen2").mockResolvedValueOnce("specimen3");
  await session.save(
    ["identified", "wishlist", "custom", "custom"],
    create,
    progress
  );
  expect(create.mock.calls.map((call) => call[0])).toEqual([
    "identified",
    "wishlist",
    "wishlist",
    "custom",
  ]);
  expect(session.completedIds).toEqual(["identified", "wishlist", "custom"]);
});

test("blocks a second simultaneous save and permits later retries", async () => {
  const session = new DestinationSaveSession();
  let finish!: (id: string) => void;
  const first = session.save(
    ["identified"],
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
    jest.fn()
  );
  await expect(
    session.save(["identified"], jest.fn(), jest.fn())
  ).rejects.toThrow("already in progress");
  finish("specimen");
  await first;
  const duplicate = jest.fn();
  await session.save(["identified"], duplicate, jest.fn());
  expect(duplicate).not.toHaveBeenCalled();
});
