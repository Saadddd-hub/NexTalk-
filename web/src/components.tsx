import { useEffect, useRef } from "react";
import type { ChatMessage, Lead, Source } from "../../api/src/contract";
import { BrandMark } from "./icons";
import type { Status } from "./useCall";

export function Brand() {
  return (
    <div className="brand">
      <BrandMark />
      <div className="brand-text">
        <strong>Saad Builds</strong>
        <span>with WEM Studios</span>
      </div>
    </div>
  );
}

export function LeadBadge({ label }: { label: Lead["label"] }) {
  return <span className={`badge badge-${label.toLowerCase()}`}>{label}</span>;
}

const STATUS_TEXT: Record<Status, string> = {
  idle: "Ready",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Speaking",
};

export function SpeakingIndicator({ status }: { status: Status }) {
  return (
    <div className={`indicator indicator-${status}`} role="status" aria-live="polite">
      <span className="bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
      <span>{STATUS_TEXT[status]}</span>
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
        <li key={i} className={`bubble bubble-${m.role}`}>
          <span className="sr-only">{m.role === "user" ? "You: " : "Receptionist: "}</span>
          {m.content}
        </li>
      ))}
      {partial && (
        <li className="bubble bubble-user bubble-partial">
          <span className="sr-only">You: </span>
          {partial}
        </li>
      )}
    </ol>
  );
}

export function SourcesPanel({ last }: { last: { sources: Source[]; retrieval: string; ms: number } | null }) {
  if (!last) {
    return (
      <section className="card sources" aria-labelledby="sources-h">
        <h2 id="sources-h">How I answered</h2>
        <p className="muted">After each reply I show which part of the business information I used, so you can check my answer.</p>
      </section>
    );
  }
  const { sources, retrieval, ms } = last;
  const [used, ...rest] = sources;
  return (
    <section className="card sources" aria-labelledby="sources-h">
      <h2 id="sources-h">How I answered</h2>
      {!used ? (
        <p className="muted">That reply did not need any business information.</p>
      ) : (
        <>
          <p className="source-used" aria-current="true">
            <span className="chip">Source used</span> <strong>{used.heading}</strong>
            <span className="score">match {used.score.toFixed(2)}</span>
          </p>
          <blockquote>{used.text}</blockquote>
          {rest.length > 0 && (
            <p className="muted small">
              Also considered: {rest.map((s) => s.heading).join(", ")}
            </p>
          )}
        </>
      )}
      <p className="meta">
        {retrieval} search · {ms} ms
      </p>
    </section>
  );
}
