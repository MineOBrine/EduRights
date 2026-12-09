import { modules } from "./modules";

export const STREAK_TARGET = 7;
export const RIGHTS_DEFENDER_TARGET = 5; // lower this (e.g. to 2) while testing

// Local-time date like "2026-10-04"
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Consecutive days ending today (or yesterday, so the streak isn't lost until a day is missed)
export function currentStreak(days) {
  const set = new Set(days);
  const d = new Date();
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

const completedModules = (progress) =>
  modules.filter((m) => m.stories.every((s) => progress[s.id] !== undefined)).length;

// value(state) = how far along the player is; unlocks when value >= target
export const ACHIEVEMENTS = [
  { id: "first", icon: "🌱", name: "First Steps", description: "Complete your first scenario.",
    target: 1, value: (s) => Object.keys(s.progress).length },
  { id: "perfect", icon: "🎯", name: "Perfect Score", description: "Get 100% on a quiz.",
    target: 1, value: (s) => Object.values(s.progress).filter((v) => v === 100).length },
  { id: "defender", icon: "⚖️", name: "Rights Defender", description: `Complete ${RIGHTS_DEFENDER_TARGET} rights modules.`,
    target: RIGHTS_DEFENDER_TARGET, value: (s) => completedModules(s.progress) },
  { id: "streak", icon: "🔥", name: "7-Day Streak", description: `Complete a scenario on ${STREAK_TARGET} days in a row.`,
    target: STREAK_TARGET, value: (s) => currentStreak(s.activityDays) },
  { id: "champion", icon: "🏆", name: "Module Champion", description: "Complete an entire module.",
    target: 1, value: (s) => completedModules(s.progress) },
];

// Achievements the state qualifies for that are not unlocked yet
export const evaluate = (state) =>

  ACHIEVEMENTS.filter((a) => !state.unlocked[a.id] && a.value(state) >= a.target);
  // Longest run of consecutive days ever recorded
export function longestStreak(days) {
  const sorted = [...new Set(days)].sort(); // YYYY-MM-DD sorts in date order
  let best = 0, run = 0, prev = null;
  for (const k of sorted) {
    const d = new Date(`${k}T00:00:00`);
    run = prev && Math.round((d - prev) / 86400000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}