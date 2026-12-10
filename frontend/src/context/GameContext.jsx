import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { ACHIEVEMENTS, dayKey, evaluate } from "../data/achievements";

const POINTS_PER_ANSWER = 20;
const empty = { points: 0, progress: {}, unlocked: {}, activityDays: [], attempts: {}, tally: { correct: 0, total: 0 } };

// Load a save. Anything an older save already qualifies for is granted silently (no toast).
function load(key) {
  let s;
  try { s = { ...empty, ...JSON.parse(localStorage.getItem(key)) }; } catch { s = empty; }
  const missing = evaluate(s);
  if (!missing.length) return s;
  const today = dayKey();
  return { ...s, unlocked: { ...s.unlocked, ...Object.fromEntries(missing.map((a) => [a.id, today])) } };
}

const GameContext = createContext(null);

// The key prop remounts Inner when the logged-in user changes, so each user loads their own save.
export function GameProvider({ children }) {
  const { user } = useAuth();
  const uid = user?.id ?? "guest";
  return <Inner key={uid} uid={uid}>{children}</Inner>;
}

function Inner({ uid, children }) {
  const { user, updateProfile } = useAuth();
  const KEY = `edurights-save:${uid}`;
  const [state, setState] = useState(() => load(KEY));
  const [toasts, setToasts] = useState([]); // ids of achievements to announce
  useEffect(() => localStorage.setItem(KEY, JSON.stringify(state)), [state, KEY]);

  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x !== id)), []);

  const level = Math.floor(state.points / 100) + 1;
  const moduleStats = (m) => ({
    done: m.stories.filter((s) => state.progress[s.id] !== undefined).length,
    total: m.stories.length,
  });

  const achievements = ACHIEVEMENTS.map((a) => ({
    ...a,
    isUnlocked: Boolean(state.unlocked[a.id]),
    unlockedOn: state.unlocked[a.id],
    current: Math.min(a.value(state), a.target),
  }));
  const badges = achievements.filter((a) => a.isUnlocked);

  // Called once when a story ends. Points are awarded only the first time a story is finished.
  const finishStory = (id, correct, total) => {
    
    const score = Math.round((correct / total) * 100);
    const bestBefore = state.progress[id] === undefined ? 0 : Math.round((state.progress[id] / 100) * total);
    const earned = Math.max(0, correct - bestBefore) * POINTS_PER_ANSWER;
    const today = dayKey();

       const next = {
      points: state.points + earned,
      progress: { ...state.progress, [id]: Math.max(state.progress[id] ?? 0, score) },
      unlocked: state.unlocked,
      activityDays: state.activityDays.includes(today) ? state.activityDays : [...state.activityDays, today].slice(-60),
      attempts: { ...state.attempts, [id]: (state.attempts[id] ?? 0) + 1 },
      tally: { correct: state.tally.correct + correct, total: state.tally.total + total },
    };
    const fresh = evaluate(next); // only achievements not already unlocked
    if (fresh.length) {
      next.unlocked = { ...next.unlocked, ...Object.fromEntries(fresh.map((a) => [a.id, today])) };
      setToasts((t) => [...t.filter((x) => !fresh.some((a) => a.id === x)), ...fresh.map((a) => a.id)]);
    }
    setState(next); // replaces the whole state, so a repeated call can't double-count
    return { score, earned, unlocked: fresh };
  };

  return (
    <GameContext.Provider value={{
      ...state, level, achievements, badges, toasts, dismissToast, moduleStats, finishStory,
      name: user?.name ?? "Player", avatar: user?.avatar ?? "🦉",
      setName: (name) => user && updateProfile({ name }),
      reset: () => { setState(empty); setToasts([]); },
    }}>
      {children}
    </GameContext.Provider>
  );
}

export const useGame = () => useContext(GameContext);