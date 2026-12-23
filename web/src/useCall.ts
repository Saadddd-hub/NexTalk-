import { useCallback, useRef, useState } from "react";
import type { ChatMessage, ChatResponse, LeadCard } from "../../api/src/contract";
import { PROFILE } from "../../api/src/generated/profile";
import type { Api } from "./api";
import type { SpeechInput, SpeechOutput } from "./speech/types";

const MAX_MESSAGES = 20; // same cap as the API

export type Phase = "idle" | "active" | "ended";
export type Status = "idle" | "listening" | "thinking" | "speaking";
export type Result = { state: "none" | "loading" | "failed" } | { state: "ready"; card: LeadCard };

export interface CallDeps {
  api: Api;
  input: SpeechInput;
  output: SpeechOutput;
}

export function useCall({ api, input, output }: CallDeps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [status, setStatus] = useState<Status>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [partial, setPartial] = useState("");
  const [last, setLast] = useState<ChatResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result>({ state: "none" });
  const [voice, setVoice] = useState(true);
  const [muted, setMuted] = useState(false);
  const [times, setTimes] = useState<{ start: number; end: number | null }>({ start: 0, end: null });

  // Refs hold the latest values for callbacks fired by the speech engines.
  const messagesRef = useRef<ChatMessage[]>([]);
  const phaseRef = useRef<Phase>("idle");
  const voiceRef = useRef(true); // false = typed call: no microphone and no spoken replies
  const mutedRef = useRef(false);
  const busyRef = useRef(false);
  const callIdRef = useRef(0); // replies that belong to an older call are dropped
  // listen() needs send(), and send() needs listen() through speak(); this ref breaks the cycle.
  const sendRef = useRef<(text: string) => void>(() => {});

  const setMsgs = (m: ChatMessage[]) => {
    messagesRef.current = m;
    setMessages(m);
  };

  /** Asks for the HOT/BROWSING card. The server returns it to this page only and stores nothing. */
  const label = useCallback(async () => {
    const callId = callIdRef.current;
    if (!messagesRef.current.some((m) => m.role === "user")) return;
    setError(null);
    setResult({ state: "loading" });
    try {
      const card = await api.label(messagesRef.current);
      if (callId === callIdRef.current) setResult({ state: "ready", card });
    } catch (e) {
      if (callId !== callIdRef.current) return;
      setError((e as Error).message);
      setResult({ state: "failed" });
    }
  }, [api]);

  const end = useCallback(() => {
    if (phaseRef.current !== "active") return;
    callIdRef.current += 1;
    phaseRef.current = "ended";
    input.stop();
    output.cancel();
    setPhase("ended");
    setStatus("idle");
    setPartial("");
    setTimes((t) => ({ ...t, end: Date.now() }));
    void label();
  }, [input, output, label]);

  const listen = useCallback(() => {
    if (!input.supported || !voiceRef.current || mutedRef.current || busyRef.current || phaseRef.current !== "active") return;
    setStatus("listening");
    setPartial("");
    input.start(
      setPartial,
      (text) => {
        setPartial("");
        if (text) sendRef.current(text);
        else setStatus("idle");
      },
      (code) => {
        setStatus("idle");
        setPartial("");
        if (code === "no-speech" || code === "aborted") return;
        setError(
          code === "not-allowed" || code === "service-not-allowed"
            ? "The microphone is blocked. Allow it in your browser's site settings, or type instead."
            : `Microphone problem: ${code}. You can type instead.`,
        );
      },
    );
  }, [input]);

  const speak = useCallback(
    (text: string, done: boolean) => {
      const after = () => {
        setStatus("idle");
        if (done) end();
        else listen();
      };
      if (!output.supported || !voiceRef.current) return after();
      output.speak(text, { onStart: () => setStatus("speaking"), onEnd: after });
    },
    [output, end, listen],
  );

  const send = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean || busyRef.current || phaseRef.current !== "active") return;
      const callId = callIdRef.current;
      const history = [...messagesRef.current, { role: "user", content: clean.slice(0, 500) } as ChatMessage];
      input.stop();
      output.cancel();
      setPartial("");
      setMsgs(history);
      if (history.length >= MAX_MESSAGES) return end();
      busyRef.current = true;
      setError(null);
      setStatus("thinking");
      try {
        const res = await api.chat(history);
        if (callId !== callIdRef.current) return;
        busyRef.current = false;
        setMsgs([...history, { role: "assistant", content: res.reply, asked: res.asked }]);
        setLast(res);
        speak(res.reply, res.done);
      } catch (e) {
        if (callId !== callIdRef.current) return;
        busyRef.current = false;
        setError((e as Error).message);
        setStatus("idle");
      }
    },
    [api, input, output, end, speak],
  );
  sendRef.current = (text) => void send(text);

  const setMute = (m: boolean) => {
    mutedRef.current = m;
    setMuted(m);
  };

  const start = useCallback(
    (opts: { voice: boolean; first?: string }) => {
      callIdRef.current += 1;
      phaseRef.current = "active";
      busyRef.current = false;
      voiceRef.current = opts.voice;
      setVoice(opts.voice);
      setMute(false);
      setLast(null);
      setError(null);
      setPartial("");
      setResult({ state: "none" });
      setStatus("idle");
      setPhase("active");
      setTimes({ start: Date.now(), end: null });
      setMsgs([{ role: "assistant", content: PROFILE.greeting, asked: null }]);
      if (opts.first) void send(opts.first);
      else speak(PROFILE.greeting, false);
    },
    [speak, send],
  );

  /** Interrupts the voice, or starts the microphone after a silence. Also turns a typed call into a voice call. */
  const talk = useCallback(() => {
    voiceRef.current = true;
    setVoice(true);
    setMute(false);
    setError(null);
    output.cancel();
    listen();
  }, [output, listen]);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    setMute(next);
    if (!next) {
      if (status === "idle") listen();
    } else if (status === "listening") {
      input.stop();
      setPartial("");
      setStatus("idle");
    }
  }, [input, listen, status]);

  return { phase, status, messages, partial, last, error, result, voice, muted, times, start, end, send, talk, toggleMute, retryLabel: label };
}
