import { getCollection } from 'astro:content';
import { phases } from '../data/phases.js';
import { warmups } from '../data/warmups.js';

// All published labs, sorted 0.1, 0.2 ... 0.5, 1.1, 1.2 ... and so on.
export async function getOrderedLabs() {
  const labs = await getCollection('labs', ({ data }) => !data.draft);
  return labs.sort((a, b) => a.data.phase - b.data.phase || a.data.order - b.data.order);
}

// The label shown next to a lab, e.g. "1.3".
export function labLabel(lab) {
  return `${lab.data.phase}.${lab.data.order}`;
}

// Where the "next" button on a lab page should go.
// Inside a phase: the next lab.
// At the end of a phase: the first lab of the next phase, or that phase on the
// roadmap if it has no labs yet.
export function getNext(lab, orderedLabs) {
  const samePhase = orderedLabs.filter((l) => l.data.phase === lab.data.phase);
  const i = samePhase.findIndex((l) => l.id === lab.id);
  const nextInPhase = samePhase[i + 1];

  if (nextInPhase) {
    return {
      kind: 'lab',
      href: `/labs/${nextInPhase.id}`,
      text: `Next: ${labLabel(nextInPhase)} ${nextInPhase.data.title}`,
    };
  }

  const nextPhase = phases.find((p) => p.number === lab.data.phase + 1);
  if (!nextPhase) return null;

  const firstLab = orderedLabs.find((l) => l.data.phase === nextPhase.number);
  return {
    kind: 'phase',
    href: firstLab ? `/labs/${firstLab.id}` : `/roadmap#phase-${nextPhase.number}`,
    text: firstLab
      ? `Next phase: ${nextPhase.title}`
      : `Next phase: ${nextPhase.title} (coming soon)`,
  };
}

// Where the "previous" link on a lab page goes: the lab before this one, across phases too.
export function getPrev(lab, orderedLabs) {
  const i = orderedLabs.findIndex((l) => l.id === lab.id);
  const prev = i > 0 ? orderedLabs[i - 1] : null;
  return prev ? { href: `/labs/${prev.id}`, label: labLabel(prev), title: prev.data.title, text: `${labLabel(prev)} ${prev.data.title}` } : null;
}

// A question from another lab's "Check yourself". ['0.4', 3] is the third question in Lab 0.4.
export function getQuestion([label, number], orderedLabs) {
  const lab = orderedLabs.find((l) => labLabel(l) === label);
  const question = lab?.data.questions[number - 1];
  if (!question) throw new Error(`There's no question ${number} in Lab ${label}`);
  return { ...question, lab };
}

// Questions from earlier phases, shown before the first lab of a phase.
export function getWarmup(lab, orderedLabs) {
  if (lab.data.order !== 1) return [];
  return (warmups[lab.data.phase] ?? []).map((pick) => getQuestion(pick, orderedLabs));
}

// Roughly how long some labs take together, like "~4.5 hours".
export function totalTime(labs) {
  const minutes = labs.reduce((sum, { data }) => {
    const [first, last = first] = data.time.match(/\d+/g).map(Number);
    return sum + ((first + last) / 2) * (data.time.includes('hour') ? 60 : 1);
  }, 0);
  const hours = Math.round(minutes / 30) / 2;
  return `~${hours} ${hours === 1 ? 'hour' : 'hours'}`;
}
