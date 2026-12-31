import { useEffect } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useModules } from "../context/ModulesContext";
import { useGame } from "../context/GameContext";
import { gateFor } from "../utils/moduleGate";
import ProgressBar from "../components/ProgressBar";
import Card from "../components/Card";
import { useLanguage } from "../context/LanguageContext";

export default function Hub() {
  const { moduleId } = useParams();
  const nav = useNavigate();
  const { modules, loading, error, reload } = useModules();
  const { level, progress, moduleStats, showLocked } = useGame();
  const { t } = useLanguage();

  const mod = modules.find((m) => m.id === moduleId);
  const locked = mod ? gateFor(modules, mod, progress, level).locked : false;

  // typed the URL of a locked module? Explain why it is locked
  useEffect(() => { if (locked) showLocked(mod); }, [locked]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading) {
    return <div className="screen"><p>{t("common.loading")}</p></div>;
  }
  if (error) {
    return (
      <div className="screen">
        <div className="error" role="alert">{error}</div>
        <button className="btn" onClick={reload}>{t("common.tryAgain")}</button>
      </div>
    );
  }

  if (!mod || locked) return <Navigate to="/scenarios" replace />;
  const { done, total } = moduleStats(mod);

  return (
    <div className="screen">
      <Link to="/scenarios" className="back">{t("mod.back")}</Link>
      <h1 className="title">{mod.title}</h1>
      <div className="panel">
        <p className="intro">{mod.intro}</p>
        <div className="row"><b>{t("mod.completion")}</b><b className="purple">{t("mod.doneOf", { done, total })}</b></div>
        <ProgressBar value={(done / total) * 100} />
      </div>
      <h2 className="sec">{t("mod.chapters")}</h2>
      <div className="grid">
        {mod.stories.map((s, i) => {
          const score = progress[s.id];
          const isDone = score !== undefined;
          const unlocked = i === 0 || progress[mod.stories[i - 1].id] !== undefined;
          return (
            <Card key={s.id} title={s.title} locked={!unlocked} highlight={unlocked && !isDone}
              emoji={isDone ? "✅" : unlocked ? "📖" : "🔒"} tone={isDone ? "peach" : "lav"}
              sub={isDone ? t("mod.bestCompleted", { score }) : unlocked ? t("mod.tapStart") : t("mod.unlocksAfter", { n: i })}
              onClick={() => nav(`/story/${mod.id}/${s.id}`)} />
          );
        })}
      </div>
    </div>
  );
}