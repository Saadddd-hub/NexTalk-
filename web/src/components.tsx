import { useEffect, useRef } from "react";
import type { ChatMessage, Lead, Source } from "../../api/src/contract";
import type { Status } from "./useCall";

export function LeadBadge({ label }: { label: Lead["label"] }) {
  return <span className={`badge badge-${label.toLowerCase()}`}>{label}</span>;
}

export function SpeakingIndicator({ status }: { status: Status }) {
  const text = { idle: "Ready", listening: "Listening", thinking: "Thinking", speaking: "Speaking" }[status];
  return (
    <div className={`indicator indicator-${status}`} role="status" aria-live="polite">
      <span className="bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
      <span>{text}</span>
    </div>
  );
}

export function Transcript({ messages, partial }: { messages: ChatMessage[]; partial: string }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, partial]);
  return (
    <ol className="transcript" aria-label="Call transcript" ref={ref}>
      {messages.map((m, i) => (
        <li key={i} className={`line line-${m.role}`}>
          <span className="who">{m.role === "user" ? "Caller" : "NexTalk"}</span>
          <span>{m.content}</span>
        </li>
      ))}
      {partial && (
        <li className="line line-user line-partial">
          <span className="who">Caller</span>
          <span>{partial}</span>
        </li>
      )}
    </ol>
  );
}

export function SourcesPanel({ sources, retrieval, ms }: { sources: Source[]; retrieval: string; ms: number }) {
  return (
    <section className="panel" aria-labelledby="sources-h">
      <h2 id="sources-h">Answer source</h2>
      {sources.length === 0 ? (
        <p className="muted">No business info was used for the last reply.</p>
      ) : (
        <>
          <p className="muted">
            Search: {retrieval}. Reply took {ms} ms.
          </p>
          <ul className="sources">
            {sources.map((s, i) => (
              <li key={s.id} className={i === 0 ? "source source-used" : "source"} aria-current={i === 0 ? "true" : undefined}>
                <strong>
                  {s.heading}
                  {i === 0 && <span className="used"> (used)</span>}
                </strong>
                <span className="score">match {s.score.toFixed(2)}</span>
                <p>{s.text}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export function LeadsList({ leads, onRefresh }: { leads: Lead[]; onRefresh: () => void }) {
  return (
    <section className="panel" aria-labelledby="leads-h">
      <div className="row">
        <h2 id="leads-h">Leads</h2>
        <button type="button" className="btn btn-small" onClick={onRefresh}>
          Refresh
        </button>
      </div>
      {leads.length === 0 ? (
        <p className="muted">No leads yet. Finish a call to add one.</p>
      ) : (
        <ul className="leads">
          {leads.map((l) => (
            <li key={l.id} className="lead">
              <div className="row">
                <strong>{l.name ?? "Unnamed caller"}</strong>
                <LeadBadge label={l.label} />
              </div>
              <p>{l.reason}</p>
              <p className="muted">
                {l.need} | {l.budget} | {l.timeline}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
