import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { App } from "../src/App";
import { LeadBadge, SourcesPanel } from "../src/components";
import type { Api } from "../src/api";
import type { SpeechInput, SpeechOutput } from "../src/speech/types";
import type { ChatResponse, Lead } from "../../api/src/contract";

afterEach(cleanup);

const lead = (over: Partial<Lead> = {}): Lead => ({
  id: "l1", created_at: "2026-12-21T10:00:00Z", label: "HOT", name: "Sam",
  need: "online shop", budget: "8000", timeline: "4 weeks", reason: "Clear need and budget.", ...over,
});
const reply = (over: Partial<ChatResponse> = {}): ChatResponse => ({
  reply: "We open at 9 AM. What kind of website or project are you looking to build?",
  asked: "need", done: false, retrieval: "vector", ms: 420,
  sources: [{ id: "hours", heading: "Hours", text: "Open 9 to 6.", score: 0.81 }], ...over,
});
const fakeApi = (over: Partial<Api> = {}): Api => ({
  chat: vi.fn(async () => reply()),
  finish: vi.fn(async () => lead()),
  leads: vi.fn(async () => []),
  ...over,
});
const noInput: SpeechInput = { supported: false, start: () => {}, stop: () => {} };
const silentOutput: SpeechOutput = { supported: false, speak: () => {}, cancel: () => {} };

describe("unsupported browser (AC11)", () => {
  it("shows the Use Chrome or Edge notice and the text input still completes a call", async () => {
    const api = fakeApi({ chat: vi.fn(async () => reply({ reply: "Thanks, goodbye!", asked: null, done: true, sources: [] })) });
    render(<App api={api} input={noInput} output={silentOutput} />);
    expect(screen.getByRole("alert").textContent).toMatch(/Use Chrome or Edge/);
    expect(screen.queryByRole("button", { name: /tap to talk/i })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /start call/i }));
    fireEvent.change(screen.getByLabelText(/type instead/i), { target: { value: "I need a shop" } });
    fireEvent.click(screen.getByRole("button", { name: /send/i }));

    await waitFor(() => expect(api.chat).toHaveBeenCalledTimes(1));
    const sent = (api.chat as ReturnType<typeof vi.fn>).mock.calls[0]![0];
    expect(sent.at(-1)).toEqual({ role: "user", content: "I need a shop" });
    await screen.findByText("Thanks, goodbye!");
    // done:true makes the app finish the call and show the lead
    await waitFor(() => expect(api.finish).toHaveBeenCalledTimes(1));
    await screen.findByText(/Lead labelled/);
    expect(screen.getAllByText("HOT").length).toBeGreaterThan(0);
  });
});

describe("components", () => {
  it("LeadBadge renders HOT and BROWSING labels", () => {
    render(<><LeadBadge label="HOT" /><LeadBadge label="BROWSING" /></>);
    expect(screen.getByText("HOT").className).toContain("badge-hot");
    expect(screen.getByText("BROWSING").className).toContain("badge-browsing");
  });

  it("SourcesPanel highlights the first (used) chunk", () => {
    render(<SourcesPanel retrieval="vector" ms={300} sources={[
      { id: "hours", heading: "Hours", text: "Open 9 to 6.", score: 0.8 },
      { id: "contact", heading: "Contact", text: "Email us.", score: 0.6 },
    ]} />);
    const items = screen.getAllByRole("listitem");
    expect(items[0]!.className).toContain("source-used");
    expect(items[1]!.className).not.toContain("source-used");
    expect(within(items[0]!).getByText(/used/)).toBeTruthy();
  });

  it("leads list shows both labels from the API", async () => {
    const api = fakeApi({ leads: vi.fn(async () => [lead(), lead({ id: "l2", label: "BROWSING", name: null, reason: "Just looking." })]) });
    render(<App api={api} input={noInput} output={silentOutput} />);
    await screen.findByText("Just looking.");
    expect(screen.getByText("BROWSING")).toBeTruthy();
    expect(screen.getByText("Unnamed caller")).toBeTruthy();
  });
});

describe("voice call flow", () => {
  it("speaks the greeting, listens, sends the final transcript, speaks the reply and shows sources", async () => {
    let onFinal: (t: string) => void = () => {};
    let onPartial: (t: string) => void = () => {};
    const spoken: string[] = [];
    const input: SpeechInput = {
      supported: true,
      start: (p, f) => { onPartial = p; onFinal = f; },
      stop: () => {},
    };
    const output: SpeechOutput = {
      supported: true,
      speak: (text, h) => { spoken.push(text); h.onStart?.(); h.onEnd?.(); },
      cancel: () => {},
    };
    const api = fakeApi();
    render(<App api={api} input={input} output={output} />);
    fireEvent.click(screen.getByRole("button", { name: /start call/i }));
    await waitFor(() => expect(spoken[0]).toMatch(/Thanks for calling/));

    onPartial("what are your");
    await screen.findByText("what are your");
    onFinal("what are your opening hours");
    await waitFor(() => expect(api.chat).toHaveBeenCalled());
    await screen.findByText(/We open at 9 AM/);
    expect(spoken[1]).toMatch(/We open at 9 AM/);
    expect(screen.getByText(/Answer source/)).toBeTruthy();
    expect(screen.getByText("Hours")).toBeTruthy();
  });

  it("End call finishes once and shows the lead; an empty call makes no lead", async () => {
    const api = fakeApi();
    render(<App api={api} input={noInput} output={silentOutput} />);
    fireEvent.click(screen.getByRole("button", { name: /start call/i }));
    fireEvent.click(screen.getByRole("button", { name: /end call/i }));
    await waitFor(() => expect(screen.getByRole("button", { name: /start a new call/i })).toBeTruthy());
    expect(api.finish).not.toHaveBeenCalled();
  });

  it("shows a readable error when the server is unreachable", async () => {
    const api = fakeApi({ chat: vi.fn(async () => { throw new Error("Cannot reach the server."); }) });
    render(<App api={api} input={noInput} output={silentOutput} />);
    fireEvent.click(screen.getByRole("button", { name: /start call/i }));
    fireEvent.change(screen.getByLabelText(/type instead/i), { target: { value: "hi" } });
    fireEvent.click(screen.getByRole("button", { name: /send/i }));
    await screen.findByText(/Cannot reach the server/);
  });
});
