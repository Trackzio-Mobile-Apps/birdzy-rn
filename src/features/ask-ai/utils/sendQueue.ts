/** Keep quota checks, replies and usage writes in send order across all entry points. */
export function createAskAiSendQueue() {
  let tail: Promise<void> = Promise.resolve();
  return (send: () => Promise<void>): Promise<void> => {
    const pending = tail.then(send);
    // A failed task must not prevent later messages from being sent.
    tail = pending.catch(() => undefined);
    return pending;
  };
}
