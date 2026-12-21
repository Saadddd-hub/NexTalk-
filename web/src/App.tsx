import { useMemo, useState } from "react";
import { api as realApi, type Api } from "./api";
import { Brand, SourcesPanel, SpeakingIndicator, Transcript } from "./components";
import { MicIcon, PhoneIcon, PhoneOffIcon, SendIcon } from "./icons";
import { createSpeechInput, createSpeechOutput } from "./speech/webSpeech";
import type { SpeechInput, SpeechOutput } from "./speech/types";
import { useCall } from "./useCall";

interface Props {
  api?: Api;
  input?: SpeechInput;
  output?: SpeechOutput;
}

export function App({ api = realApi, input, output }: Props) {
  const speechIn = useMemo(() => input ?? createSpeechInput(), [input]);
  const speechOut = useMemo(() => output ?? createSpeechOutput(), [output]);
  const call = useCall({ api, input: speechIn, output: speechOut });
  const [text, setText] = useState("");
  const active = call.phase === "active";
  const busy = call.status === "thinking";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    void call.send(text);
    setText("");
  };

  return (
    <div className="page">
      <header className="topbar">
        <Brand />
        <a className="topbar-link" href="/admin">
          Admin
        </a>
      </header>

      <main className="layout">
        <section className="card call" aria-label="Call">
          {call.phase === "idle" && (
            <div className="hero">
              <h1>Talk to our AI receptionist</h1>
              <p className="lead">
                Ask about services, pricing, hours and timelines. I will ask three quick questions about your project so the team can follow up.
              </p>
              <button type="button" className="btn btn-primary btn-lg" onClick={call.start}>
                <PhoneIcon /> Start call
              </button>
              <p className="muted small">Your browser will ask for microphone access. You can also type.</p>
            </div>
          )}

          {call.phase !== "idle" && (
            <>
              <div className="call-head">
                <h1 className="call-title">{call.phase === "ended" ? "Call ended" : "On a call"}</h1>
                <SpeakingIndicator status={call.status} />
              </div>
              <Transcript messages={call.messages} partial={call.partial} />
            </>
          )}

          {call.phase === "ended" && (
            <div className="ended">
              <p>
                <strong>Thank you for calling.</strong> Someone from Saad Builds will follow up with you soon.
              </p>
              <button type="button" className="btn btn-primary" onClick={call.start} disabled={busy}>
                <PhoneIcon /> Start a new call
              </button>
            </div>
          )}

          {!speechIn.supported && (
            <p className="notice" role="alert">
              Voice input is not available in this browser. Use Chrome or Edge, or type your messages below.
            </p>
          )}
          {!speechOut.supported && <p className="notice">Spoken replies are not available in this browser. Replies show as text.</p>}
          {call.error && (
            <p className="error" role="alert">
              {call.error}
            </p>
          )}

          {active && (
            <div className="controls">
              {speechIn.supported && (
                <button type="button" className="btn" onClick={call.tapToTalk} disabled={busy}>
                  <MicIcon /> Tap to talk
                </button>
              )}
              <button type="button" className="btn btn-danger" onClick={call.end}>
                <PhoneOffIcon /> End call
              </button>
            </div>
          )}

          {call.phase !== "idle" && (
          <form className="composer" onSubmit={submit}>
            <label htmlFor="typed-input">Type instead of speaking</label>
            <div className="composer-row">
              <input
                id="typed-input"
                type="text"
                value={text}
                maxLength={500}
                disabled={!active || busy}
                onChange={(e) => setText(e.target.value)}
                placeholder={active ? "Type a message" : "The call has ended"}
                autoComplete="off"
              />
              <button type="submit" className="btn btn-icon" aria-label="Send message" disabled={!active || !text.trim() || busy}>
                <SendIcon />
              </button>
            </div>
          </form>
          )}
        </section>

        <SourcesPanel last={call.last} />
      </main>

      <footer className="foot">AI receptionist demo. Business information from wemstudios.in. Rebuilt in public. Follow SAAD BUILDS.</footer>
    </div>
  );
}
