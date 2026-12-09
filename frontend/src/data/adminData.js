import { ACHIEVEMENTS, currentStreak, longestStreak, dayKey } from "./achievements";
import { modules } from "./modules";

const empty = { points: 0, progress: {}, unlocked: {}, activityDays: [], attempts: {}, tally: { correct: 0, total: 0 } };

export function loadSave(uid) {
  try { return { ...empty, ...JSON.parse(localStorage.getItem(`edurights-save:${uid}`)) }; } catch { return empty; }
}
export const resetSave = (uid) => localStorage.removeItem(`edurights-save:${uid}`);

export function summarize(uid) {
  const s = loadSave(uid);
  const stories = modules.flatMap((m) => m.stories);
  const scores = stories.filter((x) => s.progress[x.id] !== undefined).map((x) => s.progress[x.id]);
  return {
    save: s,
    points: s.points,
    level: Math.floor(s.points / 100) + 1,
    storiesDone: scores.length,
    modulesDone: modules.filter((m) => m.stories.every((x) => s.progress[x.id] !== undefined)).length,
    avgScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    accuracy: s.tally.total ? Math.round((s.tally.correct / s.tally.total) * 100) : null,
    streak: currentStreak(s.activityDays),
    bestStreak: longestStreak(s.activityDays),
    badges: ACHIEVEMENTS.filter((a) => s.unlocked[a.id]),
    lastActive: [...s.activityDays].sort().pop() ?? null,
  };
}

// "new" = never played, "active" = played in the last 7 days, otherwise "inactive"
export function status(sum) {
  if (!sum.lastActive) return "new";
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  return sum.lastActive >= dayKey(cutoff) ? "active" : "inactive";
}

export const prettyDay = (k) =>
  k ? new Date(`${k}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";

export const last7 = () => Array.from({ length: 7 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (6 - i));
  return d;
});