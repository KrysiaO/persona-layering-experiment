// Fixed-concurrency task pool. Workers pull from a shared cursor, so completion
// order is whatever finishes first rather than task order — results are still
// written back to their original index.

export async function runPool(tasks, worker, concurrency) {
  const results = new Array(tasks.length);
  let nextIndex = 0;

  async function runWorker() {
    for (;;) {
      const i = nextIndex++;
      if (i >= tasks.length) return;
      results[i] = await worker(tasks[i], i);
    }
  }

  const workerCount = Math.min(concurrency, tasks.length);
  await Promise.all(Array.from({ length: workerCount }, runWorker));
  return results;
}
