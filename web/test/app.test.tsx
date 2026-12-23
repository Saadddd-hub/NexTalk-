import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { App } from "../src/App";
import { ResultCard, SourceLine } from "../src/components";
import { PROFILE } from "../../api/src/generated/profile";
import type { Api } from "../src/api";
import type { SpeechInput, SpeechOutput } from "../src/speech/types";
import type { ChatResponse, LeadCard } from "../../api/src/contract";

afterEach(cleanup);

const card: LeadCard = { label: "HOT", need: "online shop", budget: "8000 dollars", timeline: "4 weeks", reason: "Clear need." };
const reply = (over: Partial<ChatResponse> = {}): ChatResponse => ({
  reply: "We open at 9 AM. What kind of website or project are you looking to build?",
  asked: "need", done: false, retrieval: "vector", ms: 420,
  sources: [{ id: "hours", heading: "Hours", text: "Open 9 to 6.", score: 0.81 }], ...over,
});
const fakeApi = (over: Partial<Api> = {}): Api => ({
  chat: vi.fn(async () => reply()),
  label: vi.fn(async () => card),
  ...over,
});
const noInput: SpeechInput = { supported: false, start: () => {}, stop: () => {} };
const silentOutput: SpeechOutput = { supported: false, speak: () => {}, cancel: () => {} };

function voiceRig() {
  const rig = {
    spoken: [] as string[],
    starts: 0,
    final: (_: string) => {},
    partial: (_: string) => {},
    input: { supported: true, stop: () => {} } as SpeechInput,
    output: { supported: true, cancel: () => {} } as SpeechOutput,
  };
  rig.input.start = (p, f) => { rig.starts++; rig.partial = p; rig.final = f; };
  rig.output.speak = (text, h) => { rig.spoken.push(text); h.onStart?.(); h.onEnd?.(); };
  return rig;
}

const type = (value: string) => {
  fireEvent.change(screen.getByLabelText(/type instead/i), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: /send/i }));
};
const click = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));

describe("typed call", () => {
  it("never touches the microphone or speaks, and ends with the result and the offer", async () => {
    const rig = voiceRig();
    const api = fakeApi({ chat: vi.fn(async () => reply({ reply: "Thanks, goodbye!", asked: null, done: true, sources: [] })) });
    render(<App api={api} input={rig.input} output={rig.output} />);
    click(/type instead/i);
    type("I need a shop");
    await screen.findByText("What the business owner would see");
    expect(screen.getByText("HOT")).toBeTruthy();
    expect(screen.getByRole("link", { name: "DM PROJECT" }).getAttribute("href")).toBe("https://www.instagram.com/saaddd.builds/");
    expect(document.body.textContent).not.toMatch(/follow up with you/i);
    expect(api.label).toHaveBeenCalledTimes(1);
    expect(rig.starts).toBe(0);
    expect(rig.spoken).toEqual([]);
  });

  it("works in a browser that cannot listen", () => {
    render(<App api={fakeApi()} input={noInput} output={silentOutput} />);
    expect(screen.getByRole("alert").textContent).toMatch(/Use Chrome or Edge/);
    expect(screen.queryByRole("button", { name: /start call/i })).toBeNull();
    click(/type instead/i);
    expect(screen.getByLabelText(/type instead/i)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /mute|talk now/i })).toBeNull();
  });

  it("an example question starts the call and asks it", async () => {
    const api = fakeApi();
    render(<App api={api} input={noInput} output={silentOutput} />);
    click(new RegExp(PROFILE.try_1.replace("?", "\\?")));
    await screen.findByText(/We open at 9 AM/);
    const sent = (api.chat as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(sent.map((m: { content: string }) => m.content)).toEqual([PROFILE.greeting, PROFILE.try_1]);
  });

  it("a call with no caller message asks for no result", () => {
    const api = fakeApi();
    render(<App api={api} input={noInput} output={silentOutput} />);
    click(/type instead/i);
    click(/end call/i);
    expect(screen.getByRole("link", { name: "DM PROJECT" })).toBeTruthy();
    expect(api.label).not.toHaveBeenCalled();
  });

  it("shows the server's message and lets a failed result be retried", async () => {
    const label = vi.fn(async () => card).mockRejectedValueOnce(new Error("The demo has reached its limit for today."));
    render(<App api={fakeApi({ label })} input={noInput} output={silentOutput} />);
    click(/type instead/i);
    type("hi");
    await screen.findByText(/We open at 9 AM/);
    click(/end call/i);
    await screen.findByText(/limit for today/);
    click(/try again/i);
    await screen.findByText("HOT");
  });

  it("drops a reply that arrives after the call was ended and restarted", async () => {
    let answer: (r: ChatResponse) => void = () => {};
    const api = fakeApi({ chat: vi.fn(() => new Promise<ChatResponse>((r) => { answer = r; })) });
    render(<App api={api} input={noInput} output={silentOutput} />);
    click(/type instead/i);
    type("old question");
    click(/end call/i);
    click(/start again/i);
    await act(async () => answer(reply({ reply: "STALE ANSWER" })));
    expect(screen.queryByText("STALE ANSWER")).toBeNull();
  });
});

describe("voice call", () => {
  it("speaks the greeting, listens, sends the transcript, speaks the reply and shows the source", async () => {
    const rig = voiceRig();
    const api = fakeApi();
    render(<App api={api} input={rig.input} output={rig.output} />);
    click(/start call/i);
    expect(rig.spoken[0]).toBe(PROFILE.greeting);
    act(() => rig.partial("what are your"));
    await screen.findByText("what are your");
    act(() => rig.final("what are your opening hours"));
    await screen.findByText(/We open at 9 AM/);
    expect(rig.spoken[1]).toMatch(/We open at 9 AM/);
    expect(screen.getByText("Hours")).toBeTruthy();
  });

  it("mute stops the microphone from restarting after a reply", async () => {
    const rig = voiceRig();
    render(<App api={fakeApi()} input={rig.input} output={rig.output} />);
    click(/start call/i);
    expect(rig.starts).toBe(1);
    click(/^mute$/i);
    expect(screen.getByText("Microphone off")).toBeTruthy();
    type("hello");
    await screen.findByText(/We open at 9 AM/);
    expect(rig.starts).toBe(1);
    click(/unmute/i);
    expect(rig.starts).toBe(2);
  });
});

describe("home and components", () => {
  it("has no admin link and says nothing is saved", () => {
    render(<App api={fakeApi()} input={noInput} output={silentOutput} />);
    expect(screen.queryByRole("link", { name: /admin/i })).toBeNull();
    expect(screen.getByText(/does not save your call/i)).toBeTruthy();
    expect(screen.getByText("Example result")).toBeTruthy();
  });

  it("result card shows both labels", () => {
    render(<><ResultCard title="a" card={card} /><ResultCard title="b" card={{ ...card, label: "BROWSING" }} /></>);
    expect(screen.getByText("HOT").className).toContain("badge-hot");
    expect(screen.getByText("BROWSING").className).toContain("badge-browsing");
  });

  it("source line names the used section and keeps details folded", () => {
    render(<SourceLine last={{ retrieval: "vector", ms: 1300, sources: [
      { id: "hours", heading: "Hours", text: "Open 9 to 6.", score: 0.8 },
      { id: "contact", heading: "Contact", text: "Email us.", score: 0.6 },
    ]}} />);
    expect(screen.getByText("Hours").closest("details")!.open).toBe(false);
    expect(screen.getByText(/Also checked: Contact/)).toBeTruthy();
  });
});
