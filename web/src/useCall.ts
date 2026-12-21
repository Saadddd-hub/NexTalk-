import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage, ChatResponse, Lead } from "../../api/src/contract";
import type { Api } from "./api";
import type { SpeechInput, SpeechOutput } from "./speech/types";

export const GREETING = "Thanks for calling Lumen Lane Studio. How can I help you today?";
const MAX_MESSAGES = 20; // same cap as the API

export type Phase = "idle" | "active" | "ended";
export type Status = "idle" | "listening" | "thinking" | "speaking";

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
  const [leads, setLeads] = useState<Lead[]>([]);
  const [newLead, setNewLead] = useState<Lead | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Refs hold the latest values for callbacks fired by the speech engines.
  const messagesRef = useRef<ChatMessage[]>([]);
  const phaseRef = useRef<Phase>("idle");
  const busyRef = useRef(false);
  const finishedRef = useRef(false);
  const callIdRef = useRef(0);
  // listen() needs send(), and send() needs listen() through speak(); this ref breaks the cycle.
  const sendRef = useRef<(text: string) => void>(() => {});

  const setMsgs = (m: ChatMessage[]) => {
    messagesRef.current = m;
    setMessages(m);
  };
  const setPhaseBoth = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const refreshLeads = useCallback(async () => {
    try {
      setLeads(await api.leads());
    } catch (e) {
      setError((e as Error).message);
    }
  }, [api]);

  useEffect(() => {
    void refreshLeads();
  }, [refreshLeads]);

  const finish = useCallback(async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    input.stop();
    output.cancel();
    setPhaseBoth("ended");
    setStatus("idle");
    setPartial("");
    const history = messagesRef.current;
    if (!history.some((m) => m.role === "user")) return;
    setStatus("thinking");
    try {
      const lead = await api.finish(history);
      setNewLead(lead);
      setLeads((prev) => [lead, ...prev.filter((l) => l.id !== lead.id)].slice(0, 50));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setStatus("idle");
    }
  }, [api, input, output]);

  const listen = useCallback(() => {
    if (!input.supported || phaseRef.current !== "active") return;
    setStatus("listening");
    setPartial("");
    const callId = callIdRef.current;
    input.start(
      (text) => callId === callIdRef.current && setPartial(text),
      (text) => {
        if (callId !== callIdRef.current) return;
        setPartial("");
        if (text) sendRef.current(text);
      },
      (code) => {
        if (callId !== callIdRef.current) return;
        setStatus("idle");
        setPartial("");
        if (code !== "no-speech" && code !== "aborted") setError(`Microphone problem: ${code}. You can type instead.`);
      },
    );
  }, [input]);

  const speak = useCallback(
    (text: string, done: boolean) => {
      const after = () => {
        setStatus("idle");
        if (done) void finish();
        else listen();
      };
      if (!output.supported) return after();
      output.speak(text, { onStart: () => setStatus("speaking"), onEnd: after });
    },
    [output, finish, listen],
  );

  const send = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean || busyRef.current || phaseRef.current !== "active") return;
      const history = [...messagesRef.current, { role: "user", content: clean.slice(0, 500) } as ChatMessage];
      if (history.length >= MAX_MESSAGES) {
        setMsgs(history);
        setError("This call reached the message limit, so it is ending.");
        void finish();
        return;
      }
      busyRef.current = true;
      input.stop();
      setError(null);
      setMsgs(history);
      setStatus("thinking");
      try {
        const res = await api.chat(history);
        setMsgs([...history, { role: "assistant", content: res.reply, asked: res.asked }]);
        setLast(res);
        busyRef.current = false;
        speak(res.reply, res.done);
      } catch (e) {
        busyRef.current = false;
        setError((e as Error).message);
        setStatus("idle");
      }
    },
    [api, input, finish, speak],
  );
  sendRef.current = (text) => void send(text);

  const start = useCallback(() => {
    callIdRef.current += 1;
    finishedRef.current = false;
    busyRef.current = false;
    setNewLead(null);
    setLast(null);
    setError(null);
    setPartial("");
    setPhaseBoth("active");
    setMsgs([{ role: "assistant", content: GREETING, asked: null }]);
    speak(GREETING, false);
  }, [speak]);

  const end = useCallback(() => {
    callIdRef.current += 1;
    void finish();
  }, [finish]);

  const tapToTalk = useCallback(() => {
    output.cancel();
    listen();
  }, [output, listen]);

  return { phase, status, messages, partial, last, leads, newLead, error, start, end, send, tapToTalk, refreshLeads };
}
