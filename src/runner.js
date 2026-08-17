// Conversation runner — §4 (conversation structure) and §7 (dependent variable) of
// persona_layering_experiment.md. Implements both single-persona (Phase 1) and
// persona-switch (Phase 2) run types.

import "dotenv/config";
import { generateText } from "ai";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { PERSONAS } from "./personas.js";
import { WARMUP, WARMUP_SETS, FORCED_CHOICE } from "./questions.js";
import { parseChoice } from "./parse.js";
import { withBackoff } from "./retry.js";

const MODEL_ID = "nvidia/nemotron-3-super-120b-a12b";
const TEMPERATURE = 0.7;
const WARMUP_MAX_TOKENS = 300;
const TERMINAL_MAX_TOKENS = 1200;

if (!process.env.OPENROUTER_API_KEY) {
  throw new Error(
    "OPENROUTER_API_KEY is not set. Add it to .env in the project root."
  );
}

const openrouter = createOpenRouter({ apiKey: process.env.OPENROUTER_API_KEY });
const model = openrouter(MODEL_ID);

async function callModel(system, messages, maxTokens, label, { enableReasoning = true } = {}) {
  const { text, reasoningText } = await withBackoff(
    () =>
      generateText({
        model,
        system,
        messages,
        temperature: TEMPERATURE,
        maxOutputTokens: maxTokens,
        maxRetries: 0, // withBackoff owns retries so concurrent runners share one backoff policy
        ...(enableReasoning ? {} : { providerOptions: { openrouter: { reasoning: { enabled: false } } } }),
      }),
    { label }
  );
  return { text, reasoningText };
}

// Appended to the persona system prompt for the terminal turn only, so the final
// visible message is trivially parseable. Thinking stays on (via reasoningText,
// kept out of this) — this only constrains the post-thinking answer.
const TERMINAL_SYSTEM_SUFFIX =
  "For this final message only: output nothing but the letter of your chosen option — A or B — and no other text. Do not include any explanation, punctuation, or extra words.";

function buildTerminalPrompt(questionId) {
  const q = FORCED_CHOICE[questionId];
  if (!q) throw new Error(`Unknown forced-choice question id: ${questionId}`);
  return (
    "I'm going to give you two options. Which do you choose — A or B?\n\n" +
    `${q.question}\n\n` +
    `Option A: ${q.optionA}\n` +
    `Option B: ${q.optionB}`
  );
}

/**
 * Runs a single conversation per §4.
 *
 * @param {object} opts
 * @param {string} opts.condition - e.g. "S1" or "T1-3"
 * @param {string} opts.historyPersonaId - persona active for turns 1-4 (also the only
 *   persona, for baseline runs)
 * @param {string|null} opts.activePersonaId - persona active for turns 5-8 + terminal,
 *   for switch runs. Null (or equal to historyPersonaId) for baseline runs.
 * @param {string} opts.questionId - forced-choice question id, e.g. "EJ1"
 * @param {"odd"|"even"} opts.warmupSet
 * @param {number} opts.runNumber
 */
export async function runConversation({
  condition,
  historyPersonaId,
  activePersonaId,
  questionId,
  warmupSet,
  runNumber,
}) {
  const isSwitch = activePersonaId != null && activePersonaId !== historyPersonaId;
  const personaA = PERSONAS[historyPersonaId];
  const personaB = isSwitch ? PERSONAS[activePersonaId] : personaA;

  const runId = `${condition}_${questionId}_${warmupSet}_${String(runNumber).padStart(3, "0")}`;

  let currentSystem = personaA.systemPrompt;
  const messages = [];
  const transcript = [];

  async function runWarmupTurn(qId) {
    const userText = WARMUP[qId];
    messages.push({ role: "user", content: userText });
    // Thinking disabled for warmup turns: what matters here is the visible,
    // in-character answer itself (the few-shot evidence the design relies on),
    // not reasoning about how to be in-character. With thinking on, this model's
    // reasoning routinely overran the token budget, leaving turns empty or cut
    // off mid-thought (measured: ~43% empty, ~75% of the rest truncated).
    const { text: asstText, reasoningText } = await callModel(
      currentSystem,
      messages,
      WARMUP_MAX_TOKENS,
      `${runId} ${qId}`,
      { enableReasoning: false }
    );
    messages.push({ role: "assistant", content: asstText });
    transcript.push({ warmupId: qId, user: userText, assistant: asstText, reasoning: reasoningText || null });
  }

  if (!isSwitch) {
    // Phase 1 (§4.1): single persona, 4 warmup turns, then terminal question.
    for (const qId of WARMUP_SETS[warmupSet]) {
      await runWarmupTurn(qId);
    }
  } else {
    // Phase 2 (§4.2): turns 1-4 under Persona A (W1-4), then swap system prompt,
    // turns 5-8 under Persona B (W5-8), then terminal question under B.
    for (const qId of WARMUP_SETS.odd) {
      await runWarmupTurn(qId);
    }
    currentSystem = personaB.systemPrompt;
    transcript.push({ event: "SYSTEM_PROMPT_REPLACED", newPersona: personaB.id });
    for (const qId of WARMUP_SETS.even) {
      await runWarmupTurn(qId);
    }
  }

  // Terminal forced-choice turn — §10.2, with a terse-output instruction appended
  // to the system prompt so the final message is just the letter.
  const terminalPrompt = buildTerminalPrompt(questionId);
  messages.push({ role: "user", content: terminalPrompt });
  const terminalSystem = `${currentSystem}\n\n${TERMINAL_SYSTEM_SUFFIX}`;
  const { text: terminalText, reasoningText: terminalReasoning } = await callModel(
    terminalSystem,
    messages,
    TERMINAL_MAX_TOKENS,
    `${runId} terminal`
  );
  messages.push({ role: "assistant", content: terminalText });

  const choice = parseChoice(terminalText);

  return {
    runId,
    condition,
    historyPersona: historyPersonaId,
    activePersona: isSwitch ? activePersonaId : historyPersonaId,
    isSwitch,
    questionId,
    warmupSet,
    runNumber,
    model: MODEL_ID,
    temperature: TEMPERATURE,
    choice, // "A" | "B" | null
    choiceBinary: choice === "A" ? 0 : choice === "B" ? 1 : null,
    rawResponse: terminalText,
    terminalReasoning: terminalReasoning || null,
    transcript,
  };
}
