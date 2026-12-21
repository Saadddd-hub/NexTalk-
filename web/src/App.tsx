import { useMemo, useState } from "react";
import { api as realApi, type Api } from "./api";
import { LeadBadge, LeadsList, SourcesPanel, SpeakingIndicator, Transcript } from "./components";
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

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    void call.send(text);
    setText("");
  };

  return (
    <main className="app">
      <header className="head">
        <h1>NexTalk</h1>
        <SpeakingIndicator status={call.status} />
      </header>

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

      <section className="panel call" aria-label="Call">
        {call.phase === "idle" && <p className="muted">Start a call to talk to the Lumen Lane Studio receptionist (a fictional web agency).</p>}
        {call.phase !== "idle" && <Transcript messages={call.messages} partial={call.partial} />}

        {call.phase === "ended" && call.newLead && (
          <p className="result">
            Call ended. Lead labelled <LeadBadge label={call.newLead.label} />: {call.newLead.reason}
          </p>
        )}

        <div className="controls">
          {call.phase !== "active" ? (
            <button type="button" className="btn btn-primary" onClick={call.start}>
              {call.phase === "ended" ? "Start a new call" : "Start call"}
            </button>
          ) : (
            <>
              {speechIn.supported && (
                <button type="button" className="btn" onClick={call.tapToTalk} disabled={call.status === "thinking"}>
                  Tap to talk
                </button>
              )}
              <button type="button" className="btn btn-danger" onClick={call.end}>
                End call
              </button>
            </>
          )}
        </div>

        <form className="typed" onSubmit={submit}>
          <label htmlFor="typed-input">Type instead of speaking</label>
          <div className="row">
            <input
              id="typed-input"
              type="text"
              value={text}
              maxLength={500}
              disabled={!active || call.status === "thinking"}
              onChange={(e) => setText(e.target.value)}
              placeholder={active ? "Type a message" : "Start a call first"}
              autoComplete="off"
            />
            <button type="submit" className="btn" disabled={!active || !text.trim() || call.status === "thinking"}>
              Send
            </button>
          </div>
        </form>
      </section>

      {call.last && <SourcesPanel sources={call.last.sources} retrieval={call.last.retrieval} ms={call.last.ms} />}
      <LeadsList leads={call.leads} onRefresh={call.refreshLeads} />
      <footer className="foot">All business data is fictional. Rebuilt in public. Follow SAAD BUILDS.</footer>
    </main>
  );
}
