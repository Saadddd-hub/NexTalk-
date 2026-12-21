export interface SpeechInput {
  supported: boolean;
  start(onPartial: (text: string) => void, onFinal: (text: string) => void, onError: (code: string) => void): void;
  stop(): void;
}

export interface SpeechOutput {
  supported: boolean;
  speak(text: string, handlers: { onStart?: () => void; onEnd?: () => void }): void;
  cancel(): void;
}
