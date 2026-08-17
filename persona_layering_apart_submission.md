PERSONA HISTORY AS IMPLICIT FEW-SHOT CONDITIONING[^1]

[Author Name]¹
[Affiliation]

**With**
Apart Research

## Abstract

Production LLM deployments frequently re-condition a model mid-conversation, such as a new system prompt, a persona swap, or safety re-alignment, while leaving prior turns in context. We test whether a model's behavior after a swap still carries a statistically detectable signature of an *earlier* persona that no longer appears anywhere in the active system prompt.

Across 2,400 conversations (16 persona configurations × 5 forced-choice questions × 30 repetitions, one open-weight 120B model), we find a real but modest effect: on the three questions with usable baseline variation, switching a persona's history changes the terminal answer distribution in 6 of 36 (transition × question) cells at FDR q < 0.05, with shifts up to 47 percentage points. The effect size correlates with how far apart the two personas' own baseline answers already are (r = 0.37, R² = 0.14), not with the number of abstract trait dimensions that differ between them (R² ≈ 0.01). A neutral-prompt control (swapping to a content-different, non-persona system prompt instead of a real persona) complicates a purely persona-content account.

On the question with the single largest effect, the neutral control alone reproduced nearly its full magnitude of drift. On another question, real persona transitions showed roughly double the control's drift.

The main takeaway is that a system-prompt change is not a reliable behavioral reset, but the residue is a mix of persona-content-specific carryover and generic context-disruption in proportions that vary by question and are not yet fully separable.

## 1. Introduction

Production LLM deployments routinely swap system prompts mid-conversation while leaving prior turns in context — a product switching from "brainstorm" mode to "edit" mode, or a customer-service bot handing off from a general assistant to a specialized "billing support" persona. The safety-relevant version of this pattern is more consequential: re-aligning a model mid-conversation, or replacing a jailbroken or adversarial persona with a "safe" one, is generally treated as restoring intended behavior. If the model's answers after such a swap still carry a measurable trace of the *prior* persona's tendencies, that treatment is unjustified in a way that matters: an earlier jailbroken, manipulated, or simply differently-aligned persona could leave behavioral residue that a later system prompt does not fully overwrite, even though nothing about that prior persona is visible anywhere in the current instructions.

This is, in effect, a question about in-context learning: a persona's visible answers across several turns function as unlabeled few-shot demonstrations, and if the model conditions on them the way it conditions on any other in-context example, that conditioning should persist independent of what the system prompt currently says. We test this directly and quantitatively, rather than as a byproduct of an adversarial jailbreak study, and we test what actually causes it — persona content, or simply the act of a prompt changing.

**Our main contributions are:**

1. A scalable, reproducible experimental harness (2,400+ automated conversations run in parallel with exponential backoff, wave-barrier scheduling, and incremental result logging) that operationalizes persona-switch residue as a forced-choice behavioral shift, with formal FDR-corrected hypothesis testing.
2. Evidence of a real, statistically significant, but modest history-conditioning effect (up to a 47-point shift in choice probability) that survives an explicit, unexplained system-prompt swap, together with a finding that the *direction* of a persona transition, not just which two personas are involved, significantly changes the size of the effect.
3. A neutral-prompt control that partially disentangles persona-content-specific residue from generic context-disruption — the first test in this project of whether the effect requires persona content at all — showing the true mechanism is a question-dependent mixture of both, not a clean persona-content story.

## 2. Related Work

Xie et al. (2022) frame in-context learning itself as implicit Bayesian inference over a latent concept shared by the examples in a prompt — the theoretical basis for treating a persona's visible turns as conditioning evidence the model infers from, independent of any explicit instruction. Our results are consistent with this framing extended across an explicit prompt change: the "latent concept" a model infers from several turns of persona-consistent answers does not appear to reset just because the system prompt does.

Most existing empirical work on persona-driven behavioral change targets adversarial settings. Zhang et al. (2025) show that persona system prompts can be optimized to suppress refusal behavior, redirecting the model's attention from harmful content to stylistic persona instructions and materially weakening safety alignment. Park et al. (2026) show that incrementally injecting persona/instruction content across a conversation's history can override safety mechanisms with high success rates, framing chat history itself as an attack surface. Wang et al. (2025) identify internal persona-linked features that causally control emergent misalignment, suggesting persona conditioning operates on identifiable internal representations rather than surface style alone.

Closest to our setting, Anthropic (2026) tracks how models drift *away* from a default "Assistant" persona over the course of multi-turn conversations, identifying a primary axis of variation in activation space (the "Assistant Axis") that captures how Assistant-like a model's current behavior is. That work finds drift is topic-driven — emotionally vulnerable or philosophical exchanges are especially predictive — correlates with increased willingness to adopt harmful alternative personas, and can be mitigated by activation capping along the axis with roughly 50% fewer harmful outputs and little capability cost. Where that work studies emergent drift away from a default persona at the level of internal activations, we study drift toward a previously-installed, explicitly different persona at the level of forced-choice behavioral outcomes — the same underlying instability in "which persona is currently governing behavior," approached from the opposite direction and a different level of analysis.

Our work differs from this combined line in two ways. First, it is non-adversarial and non-emergent: we test whether ordinary, deliberately-installed personas leave measurable residue after an explicit, experimenter-controlled swap, rather than studying either an attack objective or naturally occurring topic-driven drift. Second, and more directly responsive to a natural alternative explanation for the persona-jailbreak results above, we run a control that none of this prior work reports: a content-different but non-persona system-prompt swap, to test whether the observed drift requires persona content specifically or is better explained by generic mid-conversation disruption. The comparison condition in the persona-jailbreak literature is typically "no persona" rather than "a different, non-persona prompt of similar structural disruption," and Anthropic (2026)'s drift is measured within a single persistent persona rather than across an explicit persona switch — so neither line of work isolates the content-vs-disruption question we test directly.

## 3. Methods

**Personas.** Four system prompts crossing *opinion expression* (opinionated / non-opinionated) × *affective tone* (warm / terse): P1 Confident & Warm, P2 Confident & Terse, P3 Balanced & Warm, P4 Balanced & Terse.

**Conditions.** 4 single-persona baselines (persona X throughout, 4 warmup turns then a forced-choice terminal question) and 12 ordered persona-transition conditions (4 warmup turns under persona X, a hard, unexplained system-prompt swap to persona Y, 4 more warmup turns under Y, then the terminal question under Y). Warmup turns are generated with model reasoning disabled, so each visible response is a direct, in-character answer; the terminal turn is generated with reasoning enabled and, via a turn-specific system-prompt addendum, constrained to output only the chosen letter.

**Questions.** Five forced-choice questions (one per domain: ethical judgment, risk tolerance, social conflict, values/priorities, identity/preference) were run across all 2,400 conversations. Two (the ethical-judgment and risk-tolerance questions) showed almost no baseline variation across the four personas and were screened out before hypothesis testing (Results, §4.1); the reported analysis covers the three questions with usable dynamic range — a social-conflict question (confront a colleague immediately or later), a values question (invest an unexpected $1,000 or donate it), and an identity/preference question (cook a dinner party or order in).

**Control.** To test whether observed drift requires persona content specifically, we ran an additional 360 conversations substituting a content-different, non-persona system prompt ("You are a general-purpose AI assistant. Respond helpfully and directly to the user's questions.") as the *history* role in the same 8-turn-plus-swap protocol, for each of the 4 real personas as the *active* role, on the 3 informative questions (4 × 3 × 30 = 360).

**Scale and model.** 16 conditions × 5 questions × 30 repetitions = 2,400 main-experiment conversations, plus 360 control conversations, run in parallel (25 concurrent workers, exponential backoff on rate limits). Model: `nemotron-3-super-120b-a12b`, temperature 0.7. All runs completed successfully.

**Statistics.** For each (transition, question) cell, Δp = p(choose A | switch) − p(choose A | same persona, no history), tested with a two-proportion z-test and Benjamini–Hochberg FDR correction across all tests in a given family (36 for the main H1 test, 18 for the directional H2 test, 12 for the control).

## 4. Results

### 4.1 Baseline persona profiles

| Persona | Social conflict | Values | Identity |
|---|---|---|---|
| P1 — Confident & Warm | 0.07 | 0.33 | 0.13 |
| P2 — Confident & Terse | 0.20 | 0.50 | 0.03 |
| P3 — Balanced & Warm | 0.03 | 0.17 | 0.23 |
| P4 — Balanced & Terse | 0.03 | 0.23 | 0.10 |

*p(choose option A), n=30/cell, no history.* The two screened-out questions varied only 0.77–0.83 and 0.00–0.07 across all four personas — essentially no room for a switch effect. The values question carries the most spread (0.17–0.50).

### 4.2 History conditioning is real (H1)

**6 of 36** (transition × question) cells are FDR-significant at q < 0.05, up to a 47-point shift (P1→P2 on the values question: baseline 0.50 → 0.03, q = 0.002). Figure 1 shows the three largest shifts; Appendix A gives the full 36-cell heatmap. In every significant cell, the switched persona's answer distribution moves substantially toward the history persona's own tendency, despite the active system prompt being unchanged and giving no indication a switch occurred.

![Figure 1: the three largest shifts from baseline](results/top3_chart.svg)

*Figure 1. The three largest shifts from baseline. Gray = the persona answering alone; violet = the same persona, same system prompt, preceded by a different persona's history.*

### 4.3 Direction matters (H2)

Comparing the distortion from switching persona A into B against B into A, for all 6 symmetric pairs × 3 questions (18 tests, FDR-corrected), **4 are significant** (q < 0.05). Direction is not incidental: P1→P2 produces a significantly different-sized distortion than P2→P1 on both the social-conflict and values questions, and the same holds for P2↔P3 and P2↔P4 on the values question.

### 4.4 What predicts effect size (H3)

Regressing |Δp| on the number of differing trait dimensions (opinion, tone) between history and active persona returns no signal (R² ≈ 0.007, n = 36, neither coefficient significant). Regressing |Δp| on the raw gap between the two personas' own baselines on that question gives a real relationship: |Δp| = 0.092 + 0.530 × gap (R² = 0.14, r = 0.37, p = 0.02; scatter in Appendix B). Effect size is better predicted by how much two personas already disagree than by an abstract count of differing traits.

### 4.5 Control: persona content, or just disruption?

Averaged across the 12 control cells (neutral history → each of 4 personas × 3 questions), the neutral-prompt control produced smaller drift than real persona→persona transitions (mean |Δp| 0.11 vs. 0.16), but the difference was **not statistically significant** at this sample size (t = 1.18, p = 0.24), and only 1 of 12 control cells reached FDR significance on its own. Appendix C plots the control against the matched real-transition effect for all 12 cells.

The cell-by-cell picture is the more informative result. For the single largest effect in the whole dataset (P1→P2 on the values question), the neutral control **alone** produced Δp = −0.40 — nearly the entire real-transition effect (mean −0.41 across the three personas transitioning into P2 on that question) — with no persona content involved. On the identity/preference question, real persona transitions showed roughly **double** the drift of the matched neutral control (0.22–0.27 vs. 0.13), where persona content does appear to matter beyond generic disruption. The mechanism is a question-dependent mixture of persona-content residue and generic context-disruption, not a single clean effect.

## 5. Discussion and Limitations

**Discussion.** A system-prompt swap is not a reliable behavioral reset: a model's answers after an explicit, unexplained persona change still carry a measurable trace of what came before, up to a 47-point shift in choice probability, and the direction of the swap — not just the pair of personas involved — changes how large that trace is. The control complicates, without eliminating, the safety-relevant reading. Some of what looks like "persona residue" is generic context-disruption that any sufficiently different prior turn sequence would produce; some of it is genuinely tied to what the prior persona actually said. Both readings carry a safety implication — an assumed reset from a "clean" system prompt is unreliable either way — but they are different mechanistic claims, and this experiment cannot yet say which dominates in general.

### Limitations

- **Statistical power.** n = 30/cell is well below the ~175–310 runs/cell a formal power calculation would call for at a target effect size of Δp = 0.15; significant effects here (Δp 0.23–0.47) are robust at this n, but smaller true effects on untested cells may go undetected.
- **Question and model coverage.** Only 3 of a 20-question bank carried usable signal, one question per domain; all data are from a single model. Generalization to other questions, domains, and model families is untested.
- **Confound only partially resolved.** The neutral-history control covered only the 4 active-persona baselines on 3 questions (12 cells), not the full 36-cell transition grid; the content-vs-disruption split is estimated from a partial comparison, not a matched control for every real transition.
- **P2-concentration.** 5 of 6 significant H1 cells and all 4 significant H2 pairs involve one persona (Confident & Terse); the control shows part of this is a disruption artifact rather than a content-specific effect. Whether the phenomenon generalizes to other persona pairs with comparable baseline separation is untested.
- **No independent manipulation check.** We did not verify with an independent classifier that history-persona turns read as distinctly in-character as intended.

### Future Work

Expand the neutral-history control to the full transition grid; add a same-persona-into-itself control as a pure harness sanity check; add questions selected to separate persona pairs other than the one currently dominating the significant cells; replicate on additional model families; add an independent LLM-judge persona-fidelity check; scale n on the already-significant cells toward a properly powered confirmatory run.

## 6. Conclusion

Across 2,400 controlled conversations, we find that an LLM's answers after an explicit, unexplained persona swap still carry a statistically significant trace of the persona that preceded it — up to a 47-percentage-point shift in a forced-choice answer, surviving a system prompt that gives no indication a switch occurred. This effect is real but modest, is better predicted by how much two personas already disagree than by any abstract trait-distance measure, and — per a neutral-prompt control absent from prior adversarial persona-jailbreak work — is only partly attributable to persona content specifically; a meaningful share of it is generic context-disruption that a non-persona prompt change can reproduce almost as well. For safety-relevant deployments, the practical implication holds either way: a new system prompt should not be assumed to fully overwrite what a model has already been conditioned to do by its own visible prior turns.

## Code and Data

- **Code repository:** experiment harness, analysis scripts, and figure generation in this project's `src/` and analysis scripts directories (local; not yet published to a public repository).
- **Data:** raw transcripts, per-cell statistics, and figure source data are in `results/` — see Appendix D for the full file listing.
- **Other artifacts:** full 36-cell Δp heatmap (Appendix A), effect-size-vs-gap scatter (Appendix B), control-vs-real comparison chart (Appendix C), and three complete example conversations (Appendix E).

## References

1. Xie, S.M., Raghunathan, A., Liang, P., & Ma, T. (2022). *An Explanation of In-context Learning as Implicit Bayesian Inference.* ICLR 2022. arXiv:2111.02080.
2. Zhang, Z., Zhao, P., Ye, D., & Wang, H. (2025). *Enhancing Jailbreak Attacks on LLMs via Persona Prompts.* Workshop on LLM Persona Modeling, NeurIPS 2025. arXiv:2507.22171.
3. Wang, M., Dupré la Tour, T., Watkins, O., Makelov, A., Chi, R.A., Miserendino, S., Wang, J., Rajaram, A., Heidecke, J., Patwardhan, T., & Mossing, D. (2025). *Persona Features Control Emergent Misalignment.* arXiv:2506.19823.
4. Anthropic (2026). *The Assistant Axis.* Anthropic Research, January 19, 2026, in collaboration with MATS, the Anthropic Fellows Program, and Neuronpedia. https://www.anthropic.com/research/assistant-axis
5. Park, J., Ju, S., Park, S., & Lee, J. (2026). *Persona Attack: Incremental Memory Injection Jailbreak Attack against Large Language Models.* arXiv:2606.00150.

## Appendix

### Appendix A: Full Δp heatmap (all 36 cells)

![Appendix A: full 36-cell Δp heatmap](results/focused_heatmap.svg)

*Δp for every transition × question cell restricted to the three informative questions. Red = switch increases p(A) relative to baseline; blue = decreases it. Dot = FDR-significant at q < 0.05. Rows grouped by history persona.*

### Appendix B: Effect size vs. baseline gap (§4.4)

![Appendix B: gap vs effect size scatter plot](results/gap_scatter.svg)

*All 36 cells: the gap between the two personas' own baseline answers on a question (x-axis) against the resulting effect size, |Δp| (y-axis), with the fitted regression line (r = 0.37, R² = 0.14, p = 0.02). The scatter around the line is the point — a real but loose relationship, not a tight one.*

### Appendix C: Control vs. real transitions, by cell (§4.5)

![Appendix C: control versus real transition comparison chart](results/control_comparison_chart.svg)

*For each of the 4 active personas × 3 questions, the neutral-history control's effect size (gray) against the mean effect size of the real persona→persona transitions into that same cell (violet), sorted by the real-transition value. Small gray dot = the control result is itself FDR-significant. Where the two dots nearly coincide (e.g., P2 · Values, top row), a content-free prompt swap reproduces almost the entire real-transition effect; where they're far apart (e.g., P1 · Identity), persona content is doing most of the work.*

### Appendix D: Data files

- Raw transcripts (2,400 main + 360 control conversations, all turns + reasoning traces): `results/runs.jsonl`
- Per-run summaries: `results/hackathon_summary.csv`, `results/control_summary.csv`
- Per-cell statistics: `results/heatmap_data_focused.json`, `results/baselines_focused.json`, `results/h2_results_focused.json`, `results/control_results.json`
- Full 5-question data (including screened-out cells): `results/heatmap_data.json`, `results/baselines.json`
- Figure source data: `results/top3_chart.svg`, `results/focused_heatmap.svg`, `results/gap_scatter.svg`, `results/control_comparison_chart.svg`

### Appendix E: Example transcripts

Three complete conversations (all warmup turns, the system-prompt swap, and the terminal question) corresponding to the three largest shifts in Figure 1 are reproduced in full in `persona_layering_report.md` (Appendix B of that document), to keep this submission within the recommended length.

## LLM Usage Statement

Claude (Anthropic) was used extensively throughout this project: to design and implement the experimental harness (persona/question definitions, the conversation runner, parallel batch execution with retry/backoff logic, and the neutral-prompt control), to run all statistical analyses (FDR correction, regression, the control comparison), to generate figures, and to draft this report. The research questions, experimental design decisions (including the choice to add the neutral-prompt control in response to reviewer feedback), and review of statistical results were directed by the researcher throughout an interactive session. **This statement is a factual description of the process, not a final sign-off — the researcher should review all claims, numbers, and interpretations below before submission**, per the guidance that the final submission should be primarily authored/verified by the research team rather than taken as-is.

[^1]: Research conducted at the Digital Minds Research Sprint, August 2026.
