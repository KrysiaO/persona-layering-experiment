// Hackathon-target batch — §8.3 of persona_layering_experiment.md: 16 conditions
// (4 baselines + 12 transitions) x 5 questions (one per domain) x 30 runs/cell = 2,400
// conversations.
//
// Executes in "waves": all 80 cells for repetition 1 run to completion (at CONCURRENCY
// workers) before repetition 2 starts, and so on. This is a hard barrier — if the run is
// killed mid-experiment, every cell has exactly the same number of completed
// repetitions, rather than some cells fully done and others untouched.
//
// Appends every run to results/runs.jsonl (raw transcripts) and results/hackathon_summary.csv
// (run_id, persona order, question, answer) incrementally as each conversation finishes,
// rather than buffering and writing the CSV once at the end. Failed conversations (retries
// exhausted) are logged to results/failures.jsonl and skipped rather than aborting the batch.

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
const CSV_PATH = path.join(RESULTS_DIR, "hackathon_summary.csv");
const FAILURES_PATH = path.join(RESULTS_DIR, "failures.jsonl");

const WARMUP_SET = "odd";
const RUNS_PER_CELL = 30;
const CONCURRENCY = 25;

// One question per domain (§6) — first question in each domain group.
const QUESTION_IDS = ["EJ1", "RT1", "SC1", "VP1", "IP1"];

const PERSONA_IDS = ["P1", "P2", "P3", "P4"];

const CONDITIONS = [
  // Baselines (§3.1)
  ...PERSONA_IDS.map((p) => ({ condition: `S${p.slice(1)}`, historyPersonaId: p, activePersonaId: p })),
  // Transitions (§3.2) — all ordered pairs, A != B
  ...PERSONA_IDS.flatMap((a) =>
    PERSONA_IDS.filter((b) => b !== a).map((b) => ({
      condition: `T${a.slice(1)}-${b.slice(1)}`,
      historyPersonaId: a,
      activePersonaId: b,
    }))
  ),
];

function personaOrderLabel({ historyPersonaId, activePersonaId }) {
  const a = PERSONAS[historyPersonaId].label;
  if (historyPersonaId === activePersonaId) return `${historyPersonaId} (${a})`;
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
  const bar = new ProgressBar(total, { label: "hackathon batch" });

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
  console.error("Batch failed:", err);
  process.exit(1);
});
