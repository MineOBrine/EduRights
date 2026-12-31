import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useModules } from "../context/ModulesContext";
import { useGame } from "../context/GameContext";
import { gateFor } from "../utils/moduleGate";
import ProgressBar from "../components/ProgressBar";
import { useLanguage } from "../context/LanguageContext";

export default function Play() {
  const { moduleId, storyId } = useParams(); // moduleId = topicKey, storyId = story slug
  const { logout } = useAuth();
  const { modules, loading: modulesLoading, error: modulesError, reload } = useModules();
  const { level, badges, progress, showLocked, afterSubmit } = useGame();
  const { t, ts } = useLanguage();

  const [story, setStory] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [feedback, setFeedback] = useState(null); // response from /answer
  const [answers, setAnswers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState(null); // response from /submit

  const mod = modules.find((m) => m.id === moduleId);
  const modId = mod?._id; // the quiz API needs the Mongo id, not the topicKey
  const gateLocked = mod ? gateFor(modules, mod, progress, level).locked : false;

  // typed the URL of a quiz in a locked module? Explain why it is locked
  useEffect(() => { if (gateLocked) showLocked(mod); }, [gateLocked]); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(() => {
    if (!modId) return undefined;
    let cancelled = false;
    setLoading(true);
    setError("");
    setNotFound(false);
    Promise.all([
      api.get(`/modules/${moduleId}/${storyId}`),
      api.get(`/quizzes/${modId}/${storyId}`),
    ])
      .then(([s, q]) => {
        if (cancelled) return;
        setStory(s.data.story);
        setQuestions(q.data.questions || []);
      })
      .catch((ex) => {
        if (cancelled) return;
        if (ex.response?.status === 404) setNotFound(true);
        else setError(t("play.cantLoad"));
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [modId, moduleId, storyId, t]); // reloads in the new language when it changes

  useEffect(() => load(), [load]);

  const handleApiError = (ex) => {
    const status = ex.response?.status;
    if (status === 401) { logout(); return; }
    if (status === 403) {
      showLocked(mod);
      setNotice(ts(ex.response?.data?.message) || t("play.stillLocked"));
      return;
    }
    if (!ex.response) { setNotice(t("common.cantReach")); return; }
    setNotice(ts(ex.response?.data?.message) || t("common.somethingWrong"));
  };

  const checkAnswer = async () => {
    if (busy || picked === null) return;
    setBusy(true);
    setNotice("");
    try {
      const { data } = await api.post(`/quizzes/${modId}/${storyId}/answer`, {
        questionIndex: i,
        selectedIndex: picked,
      });
      setFeedback(data);
      setAnswers((a) => { const next = [...a]; next[i] = picked; return next; });
    } catch (ex) { handleApiError(ex); }
    finally { setBusy(false); }
  };

  const next = async () => {
    if (busy) return;
    if (i + 1 < questions.length) {
      setI(i + 1);
      setPicked(null);
      setFeedback(null);
      setNotice("");
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const { data } = await api.post(`/quizzes/${modId}/${storyId}/submit`, { answers });
      await afterSubmit(data); // refreshes points, level, progress and badge toasts
      setResult(data);
    } catch (ex) { handleApiError(ex); }
    finally { setBusy(false); }
  };

  const retry = () => {
    setI(0); setPicked(null); setFeedback(null);
    setAnswers([]); setNotice(""); setResult(null);
  };

  // ---------- loading / error / guards (after all hooks) ----------
  if (modulesLoading) return <div className="screen"><p>{t("common.loading")}</p></div>;
  if (modulesError) {
    return (
      <div className="screen">
        <div className="error" role="alert">{modulesError}</div>
        <button className="btn" onClick={reload}>{t("common.tryAgain")}</button>
      </div>
    );
  }
  if (!mod) return <Navigate to="/" replace />;
  if (gateLocked) return <Navigate to="/scenarios" replace />;
  if (notFound) return <Navigate to="/" replace />;
  if (loading) return <div className="screen"><p>{t("play.loading")}</p></div>;
  if (error) {
    return (
      <div className="screen">
        <div className="error" role="alert">{error}</div>
        <button className="btn" onClick={load}>{t("common.tryAgain")}</button>
      </div>
    );
  }
  if (!story || questions.length === 0) return <Navigate to="/" replace />;

  // ---------- result screen ----------
  if (result) {
    const s = result.percent;
    const n = result.totalQuestions;
    const earned = result.pointsAwarded;

    const nextInModule = result.nextStory && result.nextStory.topicKey === mod.id ? result.nextStory : null;
    const showModuleEnd = !nextInModule;
    const nextMod = modules[modules.indexOf(mod) + 1];
    const nextGate = nextMod ? gateFor(modules, nextMod, progress, result.level) : null;
    const nextLocked = Boolean(nextGate?.locked);
    // first unfinished story of the next module (or its first story if all are done)
    const target = nextMod && (nextMod.stories.find((st) => progress[st.id] === undefined) ?? nextMod.stories[0]);

    let moduleMsg = t("play.moduleDoneDefault");
    if (!nextMod) moduleMsg = t("play.allDone");
    else if (nextGate?.reason === "score") {
      moduleMsg = t("play.scoreGate", { score: nextGate.score, required: nextGate.required, next: nextMod.title, needed: nextGate.needed });
    } else if (nextGate?.reason === "level") {
      moduleMsg = t("play.levelGate", { level: nextMod.unlockLevel, next: nextMod.title });
    }

    return (
      <div className="screen center">
        <Link to="/" className="back">{t("play.backDashboard")}</Link>
        <div className="trophy">{result.perfectScore ? "🏆" : s >= 50 ? "🌟" : "💪"}</div>
        <h1 className="win">{s === 100 ? t("play.perfect") : s >= 50 ? t("play.nice") : t("play.goodTry")}</h1>
        <p className="intro">{t("play.gotRight", { correct: result.correctCount, total: n })}</p>
        <div className="reward">
          <div><b>+{earned}</b><span>{t("play.points")}</span></div>
          <div><b>{result.level}</b><span>{t("play.level")}</span></div>
          <div><b>{badges.length}</b><span>{t("play.badges")}</span></div>
        </div>
        {!result.isFirstCompletion && (
          <p className="note">{earned > 0 ? t("play.beatBest") : t("play.replayNote")}</p>
        )}

        {showModuleEnd && (
          <div className="module-done">
            <b>{nextGate?.reason === "score" ? t("play.playedAll", { module: mod.title }) : t("play.moduleComplete", { module: mod.title })}</b>
            <p>{moduleMsg}</p>
          </div>
        )}

        <div className="actions">
          {nextInModule ? (
            <Link className="btn" to={`/story/${mod.id}/${nextInModule.slug}`}>{t("play.nextScenario")}</Link>
          ) : showModuleEnd && nextMod ? (
            <>
              {nextLocked
                ? <button className="btn" onClick={() => showLocked(nextMod)}>{t("play.nextModuleLocked", { module: nextMod.title })}</button>
                : <Link className="btn" to={`/story/${nextMod.id}/${target.id}`}>{t("play.startNext", { emoji: nextMod.emoji, module: nextMod.title })}</Link>}
              <Link className="btn ghost" to={`/module/${mod.id}`}>{t("play.backToModule")}</Link>
            </>
          ) : (
            <Link className="btn" to={`/module/${mod.id}`}>{t("play.backToModuleArrow")}</Link>
          )}
          <button className="btn ghost" onClick={retry}>{t("common.tryAgain")}</button>
        </div>
      </div>
    );
  }

  // ---------- question screen ----------
  const n = questions.length;
  const q = questions[i];
  const checked = feedback !== null;

  return (
    <div className="screen">
      <Link to={`/story/${mod.id}/${storyId}`} className="back">{t("play.backToStory")}</Link>
      <div className="play-grid">
        <aside className="recap">
          <span className="pill">{mod.title}</span>
          <h2>{story.title}</h2>
          <p>{story.narrative}</p>
          <p className="qcount">{t("play.questionOf", { n: i + 1, total: n })}</p>
          <ProgressBar value={((i + (checked ? 1 : 0)) / n) * 100} />
        </aside>
        <section>
          {q.scene && <div className="scene">{q.scene}</div>}
          <h1 className="qtitle">{q.questionText}</h1>
          <div className="options">
            {q.options.map((o, idx) => {
              let cls = "opt";
              if (!checked && picked === idx) cls += " sel";
              if (checked && idx === feedback.correctIndex) cls += " right";
              if (checked && idx === picked && !feedback.correct) cls += " wrong";
              return (
                <button key={idx} className={cls} disabled={checked || busy} onClick={() => setPicked(idx)}>
                  <i />{o}
                </button>
              );
            })}
          </div>
          {checked && (
            <div className={`feedback ${feedback.correct ? "good" : "bad"}`}>
              <b>{feedback.correct ? t("play.right") : t("play.notQuite")}</b>
              {feedback.outcome && <p className="outcome">{feedback.outcome}</p>}
              <p>{feedback.explanation}</p>
            </div>
          )}
          {notice && <div className="error" role="alert">{notice}</div>}
          {!checked
            ? <button className="btn" disabled={picked === null || busy} onClick={checkAnswer}>{busy ? t("play.checking") : t("play.submitAnswer")}</button>
            : <button className="btn" disabled={busy} onClick={next}>
                {busy ? t("play.saving") : i + 1 < n ? t("play.nextQuestion") : t("play.seeResults")}
              </button>}
        </section>
      </div>
    </div>
  );
}