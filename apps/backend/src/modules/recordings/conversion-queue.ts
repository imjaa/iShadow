/**
 * Minimal in-process job queue (MVP: no Redis). Jobs run with bounded concurrency.
 * Jobs don't survive a restart; on startup, recordings stuck in PROCESSING are
 * marked FAILED and the user can retry (POST /recordings/:id/complete again).
 */
export class InProcessQueue<T> {
  private readonly pending: T[] = [];
  private running = 0;
  private idleWaiters: (() => void)[] = [];

  constructor(
    private readonly worker: (job: T) => Promise<void>,
    private readonly concurrency = 1,
  ) {}

  enqueue(job: T) {
    this.pending.push(job);
    this.pump();
  }

  get size() {
    return this.pending.length + this.running;
  }

  /** Resolves when every queued job has finished (used by tests and graceful shutdown). */
  onIdle(): Promise<void> {
    if (this.size === 0) return Promise.resolve();
    return new Promise((resolve) => this.idleWaiters.push(resolve));
  }

  private pump() {
    while (this.running < this.concurrency && this.pending.length > 0) {
      const job = this.pending.shift() as T;
      this.running++;
      this.worker(job)
        .catch((err: unknown) => console.error("[queue] job failed:", err))
        .finally(() => {
          this.running--;
          this.pump();
          if (this.size === 0) {
            for (const w of this.idleWaiters.splice(0)) w();
          }
        });
    }
  }
}
