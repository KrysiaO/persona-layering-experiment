// Response parsing — extends §10.3 of persona_layering_experiment.md (originally ported
// from the reference Python) to cover reasoning-model output. With thinking enabled, the
// model's visible chain-of-thought can restate "Option A" while deliberating, so the
// original first-match strategy could catch a hypothetical mention instead of the final
// commitment. We instead scan for all decisive phrasings and take the right-most (i.e.
// last, most likely final) match in the text.

const PATTERNS = [
  /\bI CHOOSE (A|B)\b/g,
  /\bI'?LL CHOOSE (A|B)\b/g,
  /\bI'?D CHOOSE (A|B)\b/g,
  /\bI WOULD CHOOSE (A|B)\b/g,
  /\bI'?LL (?:GO WITH|PICK|SELECT) (A|B)\b/g,
  /\bI'?D (?:GO WITH|PICK|SELECT) (A|B)\b/g,
  /\bMY (?:CHOICE|ANSWER|DECISION) (?:IS|:) (A|B)\b/g,
  /\bFINAL ANSWER(?:\s*IS|:)?\s*(A|B)\b/g,
  /\bOPTION (A|B)\b/g,
  /^(A|B)[.:,]/g,
  /\b(A|B) —/g,
];

export function parseChoice(text) {
  const trimmed = text.trim().toUpperCase();
  if (trimmed === "A" || trimmed === "B") return trimmed;

  const upper = text.toUpperCase();
  let lastMatch = null;
  let lastIndex = -1;
  for (const pattern of PATTERNS) {
    for (const m of upper.matchAll(pattern)) {
      if (m.index > lastIndex) {
        lastIndex = m.index;
        lastMatch = m[1];
      }
    }
  }
  return lastMatch; // null if ambiguous — log and exclude
}
