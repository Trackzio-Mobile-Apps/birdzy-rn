import { createAskAiSendQueue } from "../../src/features/ask-ai/utils/sendQueue";
test("a second send checks quota only after the first reply updates usage", async () => {
  const enqueue = createAskAiSendQueue();
  let finish!: () => void;
  const reply = new Promise<void>((resolve) => {
    finish = resolve;
  });
  let usage = 0;
  let requests = 0;
  const send = async () => {
    if (usage >= 1) return;
    requests += 1;
    await reply;
    usage += 1;
  };
  const first = enqueue(send);
  const second = enqueue(send);
  await Promise.resolve();
  expect(requests).toBe(1);
  finish();
  await Promise.all([first, second]);
  expect(usage).toBe(1);
  expect(requests).toBe(1);
});
test("a failed send releases the next queued send", async () => {
  const enqueue = createAskAiSendQueue();
  const next = jest.fn(async () => {});
  const failed = enqueue(async () => {
    throw new Error("offline");
  });
  const later = enqueue(next);
  await expect(failed).rejects.toThrow("offline");
  await later;
  expect(next).toHaveBeenCalledTimes(1);
});
