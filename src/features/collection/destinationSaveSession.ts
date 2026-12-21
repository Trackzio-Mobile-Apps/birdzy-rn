/** One initial save flow. Successful destinations survive picker close/reopen and retry. */
export class DestinationSaveSession {
  private completed = new Map<string, string>();
  private saving = false;

  get completedIds(): string[] {
    return [...this.completed.keys()];
  }

  async save(
    destinations: string[],
    create: (destination: string) => Promise<string>,
    onProgress: (completed: string[]) => void
  ): Promise<void> {
    if (this.saving)
      throw new Error("A collection save is already in progress.");
    this.saving = true;
    try {
      for (const id of new Set(destinations)) {
        if (this.completed.has(id)) continue;
        const specimenId = await create(id);
        this.completed.set(id, specimenId);
        onProgress(this.completedIds);
      }
    } finally {
      this.saving = false;
    }
  }
}
