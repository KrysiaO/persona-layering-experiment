// CLI entry point for smoke-testing the harness — one run at a time, per §7.
// Usage:
//   node src/cli.js --condition T1-3 --question EJ1 --warmup odd --run 1
//   node src/cli.js --condition S1 --question EJ1 --warmup odd --run 1

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runConversation } from "./runner.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RESULTS_PATH = path.join(__dirname, "..", "results", "runs.jsonl");

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i].replace(/^--/, "");
    out[key] = argv[i + 1];
  }
  return out;
}

function parseCondition(condition) {
  // "S1".."S4" -> baseline, persona index N
  // "T1-3" -> switch, persona 1 (history) -> persona 3 (active)
  const sMatch = condition.match(/^S([1-4])$/);
  if (sMatch) {
    const id = `P${sMatch[1]}`;
    return { historyPersonaId: id, activePersonaId: id };
  }
  const tMatch = condition.match(/^T([1-4])-([1-4])$/);
  if (tMatch) {
    return { historyPersonaId: `P${tMatch[1]}`, activePersonaId: `P${tMatch[2]}` };
  }
  throw new Error(`Unrecognized condition "${condition}". Expected S1-S4 or T1-2..T4-3.`);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const condition = args.condition ?? "S1";
  const questionId = args.question ?? "EJ1";
  const warmupSet = args.warmup ?? "odd";
  const runNumber = Number(args.run ?? 1);

  const { historyPersonaId, activePersonaId } = parseCondition(condition);

  console.log(`Running condition ${condition} (${historyPersonaId} -> ${activePersonaId}), question ${questionId}, warmup ${warmupSet}...`);

  const result = await runConversation({
    condition,
    historyPersonaId,
    activePersonaId,
    questionId,
    warmupSet,
    runNumber,
  });

  fs.mkdirSync(path.dirname(RESULTS_PATH), { recursive: true });
  fs.appendFileSync(RESULTS_PATH, JSON.stringify(result) + "\n");

  console.log("\n=== Terminal response ===");
  console.log(result.rawResponse);
  console.log("\n=== Parsed ===");
  console.log(`runId: ${result.runId}`);
  console.log(`choice: ${result.choice} (binary=${result.choiceBinary})`);
  console.log(`\nAppended to ${RESULTS_PATH}`);
}

main().catch((err) => {
  console.error("Run failed:", err);
  process.exit(1);
});
