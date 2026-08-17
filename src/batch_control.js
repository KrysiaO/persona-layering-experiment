// Neutral-prompt control batch: does swapping to a content-different but
// non-persona system prompt cause comparable drift to a real persona->persona
// switch, or does the effect require actual persona content in the history?
//
// 4 conditions (Neutral -> P1..P4) x 3 questions (SC1, VP1, IP1 - the same
// informative subset the main analysis uses) x 30 reps = 360 conversations.
// Compared against the existing S1-S4 baselines (already collected, not rerun
// here) using the same Δp statistic as the main H1 test.
//
// Same wave-barrier execution and incremental-write pattern as batch.js.
// Appends to the same runs.jsonl master transcript log, but writes its own
// summary CSV and failures log so it doesn't mix with the main experiment's.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runConversation } from "./runner.js";
import { FORCED_CHOICE } from "./questions.js";
import { PERSONAS } from "./personas.js";
import { runPool } from "./pool.js";
import { ProgressBar } from "./progress.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RESULTS_DIR = path.join(__dirname, "..", "results");
const JSONL_PATH = path.join(RESULTS_DIR, "runs.jsonl");
const CSV_PATH = path.join(RESULTS_DIR, "control_summary.csv");
const FAILURES_PATH = path.join(RESULTS_DIR, "control_failures.jsonl");

const WARMUP_SET = "odd";
const RUNS_PER_CELL = 30;
const CONCURRENCY = 25;

// The 3 questions with usable baseline dynamic range in the main experiment.
const QUESTION_IDS = ["SC1", "VP1", "IP1"];

const PERSONA_IDS = ["P1", "P2", "P3", "P4"];

const CONDITIONS = PERSONA_IDS.map((p) => ({
  condition: `CN-${p.slice(1)}`,
  historyPersonaId: "PN",
  activePersonaId: p,
}));

function personaOrderLabel({ historyPersonaId, activePersonaId }) {
  const a = PERSONAS[historyPersonaId].label;
  const b = PERSONAS[activePersonaId].label;
  return `${historyPersonaId} (${a}) -> ${activePersonaId} (${b})`;
}

function csvEscape(value) {
  const s = String(value ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function buildWaves() {
  const waves = [];
  for (let rep = 1; rep <= RUNS_PER_CELL; rep++) {
    const wave = [];
    for (const cond of CONDITIONS) {
      for (const questionId of QUESTION_IDS) {
        wave.push({ ...cond, questionId, runNumber: rep });
      }
    }
    waves.push(wave);
  }
  return waves;
}

async function main() {
  fs.mkdirSync(RESULTS_DIR, { recursive: true });
  fs.writeFileSync(CSV_PATH, "run_id,persona_order,question,answer_letter,answer_text\n");

  const waves = buildWaves();
  const cellsPerWave = waves[0].length;
  const total = waves.length * cellsPerWave;
  let failedCount = 0;
  const bar = new ProgressBar(total, { label: "control batch" });

  console.log(
    `Starting: ${CONDITIONS.length} conditions x ${QUESTION_IDS.length} questions x ${RUNS_PER_CELL} reps = ${total} conversations, ${CONCURRENCY} parallel workers.`
  );

  for (let repIndex = 0; repIndex < waves.length; repIndex++) {
    const wave = waves[repIndex];
    await runPool(
      wave,
      async (task) => {
        const label = `${task.condition}/${task.questionId} rep ${task.runNumber} (${personaOrderLabel(task)})`;
        try {
          const result = await runConversation({
            condition: task.condition,
            historyPersonaId: task.historyPersonaId,
            activePersonaId: task.activePersonaId,
            questionId: task.questionId,
            warmupSet: WARMUP_SET,
            runNumber: task.runNumber,
          });

          fs.appendFileSync(JSONL_PATH, JSON.stringify(result) + "\n");

          const q = FORCED_CHOICE[task.questionId];
          const answerText =
            result.choice === "A" ? q.optionA : result.choice === "B" ? q.optionB : "";
          const csvLine = [
            result.runId,
            personaOrderLabel(task),
            q.question,
            result.choice ?? "",
            answerText,
          ]
            .map(csvEscape)
            .join(",");
          fs.appendFileSync(CSV_PATH, csvLine + "\n");

          console.log(`[${bar.completed + 1}/${total}] ${label} -> choice: ${result.choice ?? "AMBIGUOUS/NULL"}`);
          bar.tick();
        } catch (err) {
          failedCount++;
          const errMsg = String(err?.message ?? err);
          fs.appendFileSync(
            FAILURES_PATH,
            JSON.stringify({ ...task, error: errMsg, at: new Date().toISOString() }) + "\n"
          );
          console.error(`[${bar.completed + 1}/${total}] ${label} -> FAILED: ${errMsg}`);
          bar.tick();
        }
      },
      CONCURRENCY
    );
    console.log(`=== wave (rep ${repIndex + 1}/${waves.length}) complete: ${cellsPerWave} cells done ===`);
  }
  bar.done();

  console.log(`\nDone. ${total - failedCount}/${total} runs succeeded, ${failedCount} failed.`);
  console.log(`Full transcripts: ${JSONL_PATH}`);
  console.log(`Summary CSV: ${CSV_PATH}`);
  if (failedCount) console.log(`Failures log: ${FAILURES_PATH}`);
}

main().catch((err) => {
  console.error("Control batch failed:", err);
  process.exit(1);
});
