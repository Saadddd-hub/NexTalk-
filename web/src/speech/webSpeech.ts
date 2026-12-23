import type { SpeechInput, SpeechOutput } from "./types";

// The Web Speech recognition types are not in TypeScript's DOM lib, so we declare the small part we use.
interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface RecognitionEvent {
  resultIndex: number;
  results: ArrayLike<RecognitionResult>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;
type SpeechWindow = {
  SpeechRecognition?: RecognitionCtor;
  webkitSpeechRecognition?: RecognitionCtor;
  speechSynthesis?: SpeechSynthesis;
};

export function createSpeechInput(win: SpeechWindow = window as unknown as SpeechWindow): SpeechInput {
  const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
  let rec: Recognition | null = null;
  return {
    supported: Boolean(Ctor),
    start(onPartial, onFinal, onError) {
      if (!Ctor) return onError("unsupported");
      const old = rec;
      const r = new Ctor();
      rec = r;
      old?.abort();
      r.lang = "en-US";
      r.interimResults = true;
      r.continuous = false;
      let delivered = false;
      // A replaced or stopped recogniser can still fire late events; ignore them.
      r.onresult = (e) => {
        if (rec !== r) return;
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i]!;
          if (res.isFinal) {
            delivered = true;
            onFinal(res[0].transcript.trim());
            return;
          }
          interim += res[0].transcript;
        }
        onPartial(interim);
      };
      r.onerror = (e) => {
        if (rec !== r) return;
        delivered = true; // an error already reported the problem; onend must not report silence as well
        onError(e.error);
      };
      r.onend = () => {
        if (rec === r && !delivered) onError("no-speech");
      };
      r.start();
    },
    stop() {
      const old = rec;
      rec = null;
      old?.abort();
    },
  };
}

export function createSpeechOutput(win: SpeechWindow = window as unknown as SpeechWindow): SpeechOutput {
  const synth = win.speechSynthesis;
  let current: SpeechSynthesisUtterance | null = null; // also keeps Chrome from dropping the end event
  return {
    supported: Boolean(synth) && typeof SpeechSynthesisUtterance !== "undefined",
    speak(text, { onStart, onEnd }) {
      if (!synth) return onEnd?.();
      current = null;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      current = u;
      const end = () => {
        if (current !== u) return; // cancelled or replaced
        current = null;
        onEnd?.();
      };
      u.onstart = () => current === u && onStart?.();
      u.onend = end;
      u.onerror = end;
      synth.speak(u);
    },
    cancel() {
      current = null;
      synth?.cancel();
    },
  };
}
