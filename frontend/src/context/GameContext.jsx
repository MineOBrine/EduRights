import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { useAuth } from "./AuthContext";
import { useLanguage } from "./LanguageContext";
import { ACHIEVEMENTS, dayKey } from "../data/achievements";

// Icons stay in the frontend, keyed by badge id
const ICONS = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a.icon]));
const ORDER = ACHIEVEMENTS.map((a) => a.id);

// Backend badge ids -> the ids the frontend uses. Remove once Prathamesh renames them.
const BADGE_ID = {
  first_module: "first",
  perfect_score: "perfect",
  module_champion: "champion",
  rights_defender: "defender",
  seven_day_streak: "streak",
};
const toId = (id) => BADGE_ID[id] ?? id;

const empty = {
  points: 0, level: 1, pointsToNext: 100,
  progress: {}, totals: null, streak: null, badgeList: [],
};

const readJSON = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};

const GameContext = createContext(null);

// The key prop remounts Inner when the logged-in user changes, so each user loads their own data.
export function GameProvider({ children }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const uid = user?.id ?? "guest";
  return <Inner key={uid} uid={uid}>{children}</Inner>;
}

function Inner({ uid, children }) {
  const { user, updateProfile, logout } = useAuth();
  const DATES_KEY = `edurights-unlocked:${uid}`;

  const [data, setData] = useState(empty);
  const [status, setStatus] = useState(() => (localStorage.getItem("token") ? "loading" : "ready"));
  const [toasts, setToasts] = useState([]); // ids of achievements to announce
  const [lockedModule, setLockedModule] = useState(null);
  const [unlockedOn, setUnlockedOn] = useState(() => readJSON(DATES_KEY, {}));

  // Load points, level, progress, streak and badges from the server
  const refresh = useCallback(async () => {
    if (!localStorage.getItem("token")) return null;
    const { data: d } = await api.get("/users/completed");
    const progress = {};
    (d.modules || []).forEach((m) =>
      (m.stories || []).forEach((s) => {
        if (s.status === "completed") progress[s.slug] = s.bestPercent ?? 0;
      })
    );
    setData({
      points: d.level?.points ?? 0,
      level: d.level?.level ?? 1,
      pointsToNext: d.level?.pointsToNextLevel ?? 100,
      progress,
      totals: d.totals ?? null,
      streak: d.streak ?? null,
      badgeList: d.badges ?? [],
    });
    return d;
  }, []);

  const start = useCallback(() => {
    if (!localStorage.getItem("token")) { setStatus("ready"); return; }
    setStatus("loading");
    refresh()
      .then(() => setStatus("ready"))
      .catch((ex) => {
        if (ex.response?.status === 401) logout();
        else setStatus("error");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh]);

  useEffect(() => { start(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The server doesn't send unlock dates, so remember the day we first saw each badge earned
  useEffect(() => {
    const today = dayKey();
    const next = { ...unlockedOn };
    let changed = false;
    data.badgeList.forEach((b) => {
      const id = toId(b.id);
      if (b.earned && !next[id]) { next[id] = today; changed = true; }
    });
    if (changed) {
      localStorage.setItem(DATES_KEY, JSON.stringify(next));
      setUnlockedOn(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.badgeList]);

  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x !== id)), []);

  // Called by Play after a successful /submit
  const afterSubmit = useCallback(async (res) => {
    const ids = (res?.newBadges || [])
      .map((b) => toId(typeof b === "string" ? b : b.id))
      .filter((id) => ICONS[id]);
    try { await refresh(); } catch { /* the result screen already has the data */ }
    if (ids.length) setToasts((t) => [...t.filter((x) => !ids.includes(x)), ...ids]);
  }, [refresh]);

  const achievements = useMemo(
    () =>
      data.badgeList
        .map((b) => ({ ...b, id: toId(b.id) }))
        .filter((b) => ICONS[b.id])
        .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id))
        .map((b) => ({
          id: b.id,
          icon: ICONS[b.id],
          name: b.name,
          description: b.description,
          target: b.target,
          isUnlocked: Boolean(b.earned),
          unlockedOn: b.earned ? unlockedOn[b.id] : undefined,
          current: Math.min(b.progress ?? 0, b.target),
        })),
    [data.badgeList, unlockedOn]
  );
  const badges = achievements.filter((a) => a.isUnlocked);

  const { progress } = data;
  const moduleStats = (m) => ({
    done: m.stories.filter((s) => progress[s.id] !== undefined).length,
    total: m.stories.length,
  });

  // Temporary values so the Progress page keeps working until it is converted
  const activityDays = (data.streak?.last7Days ?? []).filter((d) => d.learned).map((d) => d.date);
  const tally = { correct: data.totals?.answersRight ?? 0, total: 0 };

  if (status === "loading") {
    return <div className="screen"><p>{t("common.loadingProgress")}</p></div>;
  }
  if (status === "error") {
    return (
      <div className="screen">
        <div className="error" role="alert">{t("progress.cantLoad")}</div>
        <button className="btn" onClick={start}>{t("common.tryAgain")}</button>
      </div>
    );
  }

  return (
    <GameContext.Provider value={{
      points: data.points,
      level: data.level,
      pointsToNext: data.pointsToNext,
      progress,
      totals: data.totals,
      streak: data.streak,
      activityDays,
      attempts: {},
      tally,
      achievements,
      badges,
      toasts,
      dismissToast,
      moduleStats,
      refresh,
      afterSubmit,
      lockedModule,
      showLocked: (m) => setLockedModule(m),
      closeLocked: () => setLockedModule(null),
      name: user?.name ?? "Player",
      avatar: user?.avatar ?? "🦉",
      setName: (name) => user && updateProfile({ name }),
      // Resets on the server, then re-reads the data. Errors go to the caller to show.
      reset: async () => {
        await api.delete("/users/me/progress", { data: { confirm: true } });
        localStorage.removeItem(DATES_KEY);
        setUnlockedOn({});
        setToasts([]);
        await refresh();
      },
    }}>
      {children}
    </GameContext.Provider>
  );
}

export const useGame = () => useContext(GameContext);