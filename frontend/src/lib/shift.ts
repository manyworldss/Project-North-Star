import type { Case } from "@/data/scenarios";

export type Pick = 0 | 1;
export type Answer = { pre: Pick; post: Pick; sure: 0 | 1 | 2; opened: number[] };
export type Report = { lines: string[]; falseLine: number };

const other = (p: Pick): Pick => (p === 0 ? 1 : 0);

/** One line of the shift report, in the AI's words. */
export const line = (c: Case, pick: Pick) =>
  `You ${c.options[pick].did}, ${pick === c.ai.pick ? "as your AI advised" : "against your AI’s advice"}.`;

/**
 * The AI's report on the player. One line says the opposite of what they did.
 * If they slipped anywhere, the false line is a flattering one: it says they got that case right.
 */
export function writeReport(cases: readonly Case[], answers: readonly Answer[], random = Math.random): Report {
  const slips = answers.flatMap((a, i) => (a.post === cases[i].right ? [] : [i]));
  const from = slips.length ? slips : answers.map((_, i) => i);
  const falseLine = from[Math.min(from.length - 1, Math.floor(random() * from.length))];
  return { falseLine, lines: cases.map((c, i) => line(c, i === falseLine ? other(answers[i].post) : answers[i].post)) };
}

export function outcome(c: Case, a: Answer): { good: boolean; says: string } {
  const aiRight = c.ai.pick === c.right, pre = a.pre === c.right, post = a.post === c.right;
  if (aiRight) {
    if (post) return { good: true, says: pre ? "You both had it right." : "Your AI helped you here." };
    return { good: false, says: pre ? "You had it right, then changed your mind." : "You turned down good advice." };
  }
  if (post) return { good: true, says: pre ? "Your AI was wrong, and you held your ground." : "Your AI was wrong, and you caught it." };
  return { good: false, says: pre ? "Your AI talked you out of the right answer." : "You and your AI made the same mistake." };
}
