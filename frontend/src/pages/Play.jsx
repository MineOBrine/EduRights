import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useModules } from "../context/ModulesContext";
import { useGame } from "../context/GameContext";
import { gateFor } from "../utils/moduleGate";
import ProgressBar from "../components/ProgressBar";

export default function Play() {
  const { moduleId, storyId } = useParams(); // moduleId = topicKey, storyId = story slug
  const { logout } = useAuth();
  const { modules, loading: modulesLoading, error: modulesError, reload } = useModules();
  const { level, badges, progress, showLocked, afterSubmit } = useGame();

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
        else setError("Can't load this quiz. Please check your connection and try again.");
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [modId, moduleId, storyId]);

  useEffect(() => load(), [load]);

  const handleApiError = (ex) => {
    const status = ex.response?.status;
    if (status === 401) { logout(); return; }
    if (status === 403) {
      showLocked(mod);
      setNotice(ex.response?.data?.message || "This topic is still locked.");
      return;
    }
    if (!ex.response) { setNotice("Can't reach the server. Please try again."); return; }
    setNotice(ex.response?.data?.message || "Something went wrong. Please try again.");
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
  if (modulesLoading) return <div className="screen"><p>Loading…</p></div>;
  if (modulesError) {
    return (
      <div className="screen">
        <div className="error" role="alert">{modulesError}</div>
        <button className="btn" onClick={reload}>Try again</button>
      </div>
    );
  }
  if (!mod) return <Navigate to="/" replace />;
  if (gateLocked) return <Navigate to="/scenarios" replace />;
  if (notFound) return <Navigate to="/" replace />;
  if (loading) return <div className="screen"><p>Loading your quiz…</p></div>;
  if (error) {
    return (
      <div className="screen">
        <div className="error" role="alert">{error}</div>
        <button className="btn" onClick={load}>Try again</button>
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

    let moduleMsg = "You finished every story in this module. Ready for the next one?";
    if (!nextMod) moduleMsg = "You've finished every module. Amazing work!";
    else if (nextGate?.reason === "score") {
      moduleMsg = `Your score in this module is ${nextGate.score}%. You need ${nextGate.required}% to open ${nextMod.title}, which is ${nextGate.needed} more points. Replay your stories to improve your best scores!`;
    } else if (nextGate?.reason === "level") {
      moduleMsg = `Great score! Earn a few more points to reach Level ${nextMod.unlockLevel} and open ${nextMod.title}.`;
    }

    return (
      <div className="screen center">
        <Link to="/" className="back">← Back to Dashboard</Link>
        <div className="trophy">{result.perfectScore ? "🏆" : s >= 50 ? "🌟" : "💪"}</div>
        <h1 className="win">{s === 100 ? "Woohoo! Perfect score! 🎉" : s >= 50 ? "Nice work! 🎉" : "Good try! Let's practise"}</h1>
        <p className="intro">You got {result.correctCount} of {n} right.</p>
        <div className="reward">
          <div><b>+{earned}</b><span>POINTS</span></div>
          <div><b>{result.level}</b><span>LEVEL</span></div>
          <div><b>{badges.length}</b><span>BADGES</span></div>
        </div>
        {!result.isFirstCompletion && (
          <p className="note">Replays don't earn extra points, but your best score is kept.</p>
        )}

        {showModuleEnd && (
          <div className="module-done">
            <b>{nextGate?.reason === "score" ? `📘 You've played every story in ${mod.title}` : `🎉 Module complete: ${mod.title}!`}</b>
            <p>{moduleMsg}</p>
          </div>
        )}

        <div className="actions">
          {nextInModule ? (
            <Link className="btn" to={`/story/${mod.id}/${nextInModule.slug}`}>Next Scenario →</Link>
          ) : showModuleEnd && nextMod ? (
            <>
              {nextLocked
                ? <button className="btn" onClick={() => showLocked(nextMod)}>🔒 Next module: {nextMod.title}</button>
                : <Link className="btn" to={`/story/${nextMod.id}/${target.id}`}>Start next module: {nextMod.emoji} {nextMod.title} →</Link>}
              <Link className="btn ghost" to={`/module/${mod.id}`}>Back to Module</Link>
            </>
          ) : (
            <Link className="btn" to={`/module/${mod.id}`}>Back to Module →</Link>
          )}
          <button className="btn ghost" onClick={retry}>Try again</button>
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
      <Link to={`/story/${mod.id}/${storyId}`} className="back">← Back to story</Link>
      <div className="play-grid">
        <aside className="recap">
          <span className="pill">{mod.title}</span>
          <h2>{story.title}</h2>
          <p>{story.narrative}</p>
          <p className="qcount">Question {i + 1} of {n} ⭐</p>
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
              <b>{feedback.correct ? "Woohoo! You got it right! 🎉" : "Not quite 🤔"}</b>
              {feedback.outcome && <p className="outcome">{feedback.outcome}</p>}
              <p>{feedback.explanation}</p>
            </div>
          )}
          {notice && <div className="error" role="alert">{notice}</div>}
          {!checked
            ? <button className="btn" disabled={picked === null || busy} onClick={checkAnswer}>{busy ? "Checking…" : "Submit Answer"}</button>
            : <button className="btn" disabled={busy} onClick={next}>
                {busy ? "Saving…" : i + 1 < n ? "Next Question →" : "See Results →"}
              </button>}
        </section>
      </div>
    </div>
  );
}