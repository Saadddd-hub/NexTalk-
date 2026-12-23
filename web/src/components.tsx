import { useEffect, useRef, useState } from "react";
import type { ChatMessage, LeadCard, Source } from "../../api/src/contract";
import type { Status } from "./useCall";

export const INSTAGRAM = "https://www.instagram.com/saaddd.builds/";

/** What a business owner would see. Shown to the caller, never saved. */
export function ResultCard({ card, title }: { card: LeadCard; title: string }) {
  return (
    <section className="result" aria-label={title}>
      <div className="result-head">
        <h2>{title}</h2>
        <span className={`badge badge-${card.label.toLowerCase()}`}>{card.label}</span>
      </div>
      <dl>
        <div><dt>Need</dt><dd>{card.need}</dd></div>
        <div><dt>Budget</dt><dd>{card.budget}</dd></div>
        <div><dt>Timeline</dt><dd>{card.timeline}</dd></div>
        <div><dt>Why</dt><dd>{card.reason}</dd></div>
      </dl>
    </section>
  );
}

export function Offer() {
  return (
    <section className="offer" aria-labelledby="offer-h">
      <h2 id="offer-h">Want this for your business?</h2>
      <p>Send <strong>PROJECT</strong> in a DM to @saaddd.builds on Instagram.</p>
      <a className="btn btn-primary" href={INSTAGRAM} target="_blank" rel="noopener noreferrer">DM PROJECT</a>
    </section>
  );
}

const STATUS_TEXT: Record<Status, string> = { idle: "Your turn", listening: "Listening", thinking: "Thinking", speaking: "Speaking" };

/** The large voice display. The bars show the state; they are not a live sound level. */
export function Voice({ status, note }: { status: Status; note?: string }) {
  return (
    <div className={`voice voice-${status}`}>
      <div className="bars" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
      <p className="voice-text" role="status">{note ?? STATUS_TEXT[status]}</p>
    </div>
  );
}

export function Timer({ start, end }: { start: number; end: number | null }) {
  const [now, setNow] = useState(start);
  useEffect(() => {
    if (end) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [end, start]);
  const s = Math.max(0, Math.floor(((end ?? now) - start) / 1000));
  return <span className="timer" aria-label="Call time">{Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</span>;
}

export function Transcript({ messages, partial }: { messages: ChatMessage[]; partial: string }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, partial]);
  return (
    <ol className="transcript" aria-label="Call transcript" aria-live="polite" tabIndex={0} ref={ref}>
      {messages.map((m, i) => (
        <li key={i} className={`line line-${m.role}`}>
          <span className="who">{m.role === "user" ? "You" : "NexTalk"}</span>
          {m.content}
        </li>
      ))}
      {partial && (
        <li className="line line-user line-partial">
          <span className="who">You</span>
          {partial}
        </li>
      )}
    </ol>
  );
}

/** One line saying where the last answer was looked up; the details open on click. */
export function SourceLine({ last }: { last: { sources: Source[]; retrieval: string; ms: number } }) {
  const [used, ...rest] = last.sources;
  if (!used) return null;
  return (
    <details className="source">
      <summary>Looked up in: <strong>{used.heading}</strong></summary>
      <p>{used.text}</p>
      <p className="muted">
        {rest.length > 0 && <>Also checked: {rest.map((s) => s.heading).join(", ")}. </>}
        {last.retrieval} search, match {used.score.toFixed(2)}, {(last.ms / 1000).toFixed(1)} s.
      </p>
    </details>
  );
}
