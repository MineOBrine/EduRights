import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { modules } from "../data/modules";
import { useGame } from "../context/GameContext";
import ProgressBar from "../components/ProgressBar";

export default function Play() {
  const { moduleId, storyId } = useParams();
  const { finishStory, level, badges, progress, showLocked } = useGame();
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [checked, setChecked] = useState(false);
  const [right, setRight] = useState(0);
  const [result, setResult] = useState(null);

  const mod = modules.find((m) => m.id === moduleId);
  const story = mod?.stories.find((s) => s.id === storyId);
  if (!story) return <Navigate to="/" replace />;

  const n = story.questions.length;
  const q = story.questions[i];
  const nextStory = mod.stories[mod.stories.indexOf(story) + 1];

  const submit = () => { setChecked(true); if (picked === q.answer) setRight((r) => r + 1); };
  const next = () => {
    if (i + 1 < n) { setI(i + 1); setPicked(null); setChecked(false); }
    else setResult(finishStory(story.id, right, n));
  };
  const retry = () => { setI(0); setPicked(null); setChecked(false); setRight(0); setResult(null); };

  if (result) {
    const s = result.score;

    // Module-complete logic: only on the last story, and only when every story in the module is done
    const moduleDone = mod.stories.every((st) => progress[st.id] !== undefined);
    const showModuleEnd = !nextStory && moduleDone;
    const nextMod = modules[modules.indexOf(mod) + 1];
    const nextLocked = nextMod && level < nextMod.unlockLevel;
    // first unfinished story of the next module (or its first story if all are done)
    const target = nextMod && (nextMod.stories.find((st) => progress[st.id] === undefined) ?? nextMod.stories[0]);

    return (
      <div className="screen center">
        <Link to="/" className="back">← Back to Dashboard</Link>
        <div className="trophy">{s === 100 ? "🏆" : s >= 50 ? "🌟" : "💪"}</div>
        <h1 className="win">{s === 100 ? "Woohoo! Perfect score! 🎉" : s >= 50 ? "Nice work! 🎉" : "Good try! Let's practise"}</h1>
        <p className="intro">You got {right} of {n} right.</p>
        <div className="reward">
          <div><b>+{result.earned}</b><span>POINTS</span></div>
          <div><b>{level}</b><span>LEVEL</span></div>
          <div><b>{badges.length}</b><span>BADGES</span></div>
        </div>

        {showModuleEnd && (
          <div className="module-done">
            <b>🎉 Module complete: {mod.title}!</b>
            <p>{nextMod ? "You finished every story in this module. Ready for the next one?" : "You've finished every module. Amazing work!"}</p>
          </div>
        )}

        <div className="actions">
          {nextStory ? (
            <Link className="btn" to={`/story/${mod.id}/${nextStory.id}`}>Next Scenario →</Link>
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

  const correct = picked === q.answer;
  return (
    <div className="screen">
      <Link to={`/story/${mod.id}/${story.id}`} className="back">← Back to story</Link>
      <div className="play-grid">
        <aside className="recap">
          <span className="pill">{mod.title}</span>
          <h2>{story.title}</h2>
          <p>{story.text}</p>
          <p className="qcount">Question {i + 1} of {n} ⭐</p>
          <ProgressBar value={((i + (checked ? 1 : 0)) / n) * 100} />
        </aside>
        <section>
          {q.scene && <div className="scene">{q.scene}</div>}
          <h1 className="qtitle">{q.q}</h1>
          <div className="options">
            {q.options.map((o, idx) => {
              let cls = "opt";
              if (!checked && picked === idx) cls += " sel";
              if (checked && idx === q.answer) cls += " right";
              if (checked && idx === picked && idx !== q.answer) cls += " wrong";
              return <button key={idx} className={cls} disabled={checked} onClick={() => setPicked(idx)}><i />{o}</button>;
            })}
          </div>
          {checked && (
            <div className={`feedback ${correct ? "good" : "bad"}`}>
              <b>{correct ? "Woohoo! You got it right! 🎉" : "Not quite 🤔"}</b>
              {q.outcomes && <p className="outcome">{q.outcomes[picked]}</p>}
              <p>{q.why}</p>
            </div>
          )}
          {!checked
            ? <button className="btn" disabled={picked === null} onClick={submit}>Submit Answer</button>
            : <button className="btn" onClick={next}>{i + 1 < n ? "Next Question →" : "See Results →"}</button>}
        </section>
      </div>
    </div>
  );
}