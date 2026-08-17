// Minimal tqdm-style progress bar: [####------] 33.3% | 800/2400 [elapsed 12:03, eta 24:11, 1.11it/s]
// When stdout is a TTY, redraws in place. When piped to a file (e.g. nohup > batch.log),
// tqdm itself falls back to periodic plain-line snapshots instead of carriage-return
// overwrites — this does the same, throttled to `mininterval`.

function formatDuration(seconds) {
  if (seconds == null || !isFinite(seconds)) return "?";
  const total = Math.max(0, Math.round(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

export class ProgressBar {
  constructor(total, { label = "", width = 30, mininterval = 1000 } = {}) {
    this.total = total;
    this.label = label;
    this.width = width;
    this.mininterval = mininterval;
    this.completed = 0;
    this.startTime = Date.now();
    this.lastRender = 0;
    this.isTTY = Boolean(process.stdout.isTTY);
  }

  line() {
    const elapsedSec = (Date.now() - this.startTime) / 1000;
    const frac = this.total > 0 ? this.completed / this.total : 0;
    const filled = Math.min(this.width, Math.round(this.width * frac));
    const bar = "#".repeat(filled) + "-".repeat(this.width - filled);
    const pct = (frac * 100).toFixed(1).padStart(5, " ");
    const rate = elapsedSec > 0 ? this.completed / elapsedSec : 0;
    const remaining = this.total - this.completed;
    const etaSec = rate > 0 ? remaining / rate : null;
    const rateStr = rate > 0 ? (rate >= 1 ? `${rate.toFixed(2)}it/s` : `${(1 / rate).toFixed(1)}s/it`) : "?it/s";
    return `${this.label ? this.label + " " : ""}[${bar}] ${pct}% | ${this.completed}/${this.total} [elapsed ${formatDuration(elapsedSec)}, eta ${formatDuration(etaSec)}, ${rateStr}]`;
  }

  // Advance by one and (throttled, off-TTY) render.
  tick() {
    this.completed++;
    this._maybeRender(false);
  }

  _maybeRender(force) {
    const now = Date.now();
    if (!force && !this.isTTY && now - this.lastRender < this.mininterval) return;
    this.lastRender = now;
    if (this.isTTY) {
      process.stdout.write(`\r\x1b[2K${this.line()}`);
    } else {
      console.log(this.line());
    }
  }

  done() {
    this._maybeRender(true);
    if (this.isTTY) process.stdout.write("\n");
  }
}
