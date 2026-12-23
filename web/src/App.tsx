import { useEffect, useMemo, useRef, useState } from "react";
import type { LeadCard } from "../../api/src/contract";
import { PROFILE } from "../../api/src/generated/profile";
import { api as realApi, type Api } from "./api";
import { INSTAGRAM, Offer, ResultCard, SourceLine, Timer, Transcript, Voice } from "./components";
import { BrandMark, MicIcon, MicOffIcon, PhoneIcon, PhoneOffIcon, SendIcon } from "./icons";
import { createSpeechInput, createSpeechOutput } from "./speech/webSpeech";
import type { SpeechInput, SpeechOutput } from "./speech/types";
import { useCall } from "./useCall";

interface Props {
  api?: Api;
  input?: SpeechInput;
  output?: SpeechOutput;
}

const EXAMPLE: LeadCard = {
  label: "HOT",
  need: "Online shop for a candle business",
  budget: "About 8,000 dollars",
  timeline: "Four weeks",
  reason: "Clear need, a stated budget and a close launch date.",
};
const QUESTIONS = [PROFILE.try_1, PROFILE.try_2, PROFILE.try_3];

export function App({ api = realApi, input, output }: Props) {
  const speechIn = useMemo(() => input ?? createSpeechInput(), [input]);
  const speechOut = useMemo(() => output ?? createSpeechOutput(), [output]);
  const call = useCall({ api, input: speechIn, output: speechOut });
  const [text, setText] = useState("");
  const field = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const canTalk = speechIn.supported;
  const thinking = call.status === "thinking";

  // Move focus with the screen, so keyboard and screen reader users are not left on a button that is gone.
  useEffect(() => {
    if (call.phase === "active" && !call.voice) field.current?.focus();
    else if (call.phase !== "idle") heading.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call.phase]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || thinking) return;
    void call.send(text);
    setText("");
  };

  const errorBox = call.error && <p className="error" role="alert">{call.error}</p>;

  return (
    <div className={`page page-${call.phase}`}>
      <header className="topbar">
        <a className="brand" href="/"><BrandMark /> NexTalk</a>
        <a className="topbar-link" href={INSTAGRAM} target="_blank" rel="noopener noreferrer">by SAAD BUILDS</a>
      </header>

      {call.phase === "idle" && (
        <main className="home">
          <div className="intro">
            <h1>Call an AI receptionist</h1>
            <p className="lead">
              Ask it anything about {PROFILE.name}. It answers, asks three questions, then shows you the lead it would hand to the business.
            </p>
            <div className="row">
              {canTalk && (
                <button type="button" className="btn btn-primary btn-lg" onClick={() => call.start({ voice: true })}><PhoneIcon /> Start call</button>
              )}
              <button type="button" className={`btn btn-lg ${canTalk ? "" : "btn-primary"}`} onClick={() => call.start({ voice: false })}>Type instead</button>
            </div>
            {!canTalk && <p className="notice" role="alert">This browser cannot listen to your voice. Use Chrome or Edge, or type instead.</p>}
            <h2 className="ask-h">Or start with a question</h2>
            <ul className="asks">
              {QUESTIONS.map((q) => (
                <li key={q}><button type="button" onClick={() => call.start({ voice: canTalk, first: q })}>{q}</button></li>
              ))}
            </ul>
          </div>
          <div className="example">
            <ResultCard title="Example result" card={EXAMPLE} />
            <p>Every call ends with a card like this.</p>
          </div>
          <p className="privacy">
            {PROFILE.name} is made up, so please don't share real personal details. NexTalk does not save your call. In Chrome, your speech is turned into text by Google.
          </p>
        </main>
      )}

      {call.phase === "active" && (
        <main className="call">
          <section className="stage" aria-label="Call controls">
            <div className="stage-head">
              <h1 ref={heading} tabIndex={-1}>{PROFILE.name}</h1>
              <Timer start={call.times.start} end={null} />
            </div>
            <Voice status={call.status} note={call.status !== "idle" ? undefined : call.muted ? "Microphone off" : call.voice ? undefined : "Type your message"} />
            <div className="controls">
              {canTalk && call.voice && (
                <button type="button" className="btn btn-stage" aria-pressed={call.muted} onClick={call.toggleMute}>
                  {call.muted ? <MicOffIcon /> : <MicIcon />} {call.muted ? "Unmute" : "Mute"}
                </button>
              )}
              {canTalk && (
                <button type="button" className="btn btn-stage" onClick={call.talk} disabled={thinking || call.status === "listening"}>
                  {call.status === "speaking" ? "Interrupt" : "Talk now"}
                </button>
              )}
              <button type="button" className="btn btn-end" onClick={call.end}><PhoneOffIcon /> End call</button>
            </div>
          </section>

          <section className="talk" aria-label="Conversation">
            <Transcript messages={call.messages} partial={call.partial} />
            {call.last && <SourceLine last={call.last} />}
            {errorBox}
            <form className="composer" onSubmit={submit}>
              <label htmlFor="typed-input" className="sr-only">Type instead of speaking</label>
              <input id="typed-input" ref={field} type="text" value={text} maxLength={500} autoComplete="off" placeholder="Type a message"
                onChange={(e) => setText(e.target.value)} />
              <button type="submit" className="btn btn-primary btn-icon" aria-label="Send message" disabled={!text.trim() || thinking}><SendIcon /></button>
            </form>
          </section>
        </main>
      )}

      {call.phase === "ended" && (
        <main className="ended">
          <div className="outcome">
            <h1 ref={heading} tabIndex={-1}>Call ended <Timer start={call.times.start} end={call.times.end} /></h1>
            {call.result.state === "loading" && <p className="working" role="status">Working out if you are a hot lead…</p>}
            {call.result.state === "ready" && <ResultCard title="What the business owner would see" card={call.result.card} />}
            {errorBox}
            {call.result.state === "failed" && <button type="button" className="btn" onClick={() => void call.retryLabel()}>Try again</button>}
            <Offer />
            <div className="row">
              {canTalk && <button type="button" className="btn" onClick={() => call.start({ voice: true })}><PhoneIcon /> Call again</button>}
              <button type="button" className="btn" onClick={() => call.start({ voice: false })}>{canTalk ? "Type instead" : "Start again"}</button>
            </div>
          </div>
          <section className="talk" aria-label="Conversation">
            <h2>Your call</h2>
            <Transcript messages={call.messages} partial="" />
          </section>
        </main>
      )}
    </div>
  );
}
