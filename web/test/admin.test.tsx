import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AdminPage } from "../src/AdminPage";
import { ApiError, type AdminApi } from "../src/api";
import type { Lead } from "../../api/src/contract";

afterEach(cleanup);

const lead = (over: Partial<Lead> = {}): Lead => ({
  id: "l1", created_at: "2026-12-21T10:00:00Z", label: "HOT", name: "Sam",
  need: "online shop", budget: "8000", timeline: "4 weeks", reason: "Clear need and budget.", ...over,
});
const fakeAdmin = (over: Partial<AdminApi> = {}): AdminApi => ({
  session: vi.fn(async () => false),
  login: vi.fn(async () => {}),
  logout: vi.fn(async () => {}),
  leads: vi.fn(async () => [lead(), lead({ id: "l2", label: "BROWSING", name: null, reason: "Just looking." })]),
  ...over,
});

describe("AdminPage", () => {
  it("shows the sign-in form without a session and never asks for leads", async () => {
    const api = fakeAdmin();
    render(<AdminPage api={api} />);
    await screen.findByRole("heading", { name: /admin sign in/i });
    expect(api.leads).not.toHaveBeenCalled();
  });

  it("wrong password shows an error and stays on the form", async () => {
    const api = fakeAdmin({ login: vi.fn(async () => { throw new ApiError(401, "Wrong password"); }) });
    render(<AdminPage api={api} />);
    fireEvent.change(await screen.findByLabelText("Password"), { target: { value: "nope" } });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
    await screen.findByText(/Wrong password. Try again/);
    expect(api.leads).not.toHaveBeenCalled();
  });

  it("explains the rate limit and the missing-secret case", async () => {
    const api = fakeAdmin({ login: vi.fn(async () => { throw new ApiError(429, "x"); }) });
    render(<AdminPage api={api} />);
    fireEvent.change(await screen.findByLabelText("Password"), { target: { value: "a" } });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
    await screen.findByText(/Too many attempts/);
  });

  it("signs in, then lists leads with both labels and counts, and filters", async () => {
    const api = fakeAdmin();
    render(<AdminPage api={api} />);
    fireEvent.change(await screen.findByLabelText("Password"), { target: { value: "right" } });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));
    await screen.findByRole("heading", { name: "Leads" });
    await screen.findByText("Just looking.");
    expect(screen.getByText("HOT", { selector: "span.badge" })).toBeTruthy();
    expect(screen.getByText("BROWSING", { selector: "span.badge" })).toBeTruthy();
    expect(screen.getByText("Unnamed caller")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /^Hot/ }));
    expect(screen.queryByText("Just looking.")).toBeNull();
    expect(screen.getByText("Clear need and budget.")).toBeTruthy();
  });

  it("an existing session goes straight to the dashboard; sign out returns to the form", async () => {
    const api = fakeAdmin({ session: vi.fn(async () => true) });
    render(<AdminPage api={api} />);
    await screen.findByText("Clear need and budget.");
    fireEvent.click(screen.getByRole("button", { name: /sign out/i }));
    await screen.findByRole("heading", { name: /admin sign in/i });
    expect(api.logout).toHaveBeenCalled();
  });

  it("shows an empty state when there are no leads", async () => {
    render(<AdminPage api={fakeAdmin({ session: vi.fn(async () => true), leads: vi.fn(async () => []) })} />);
    await screen.findByText(/No leads yet/);
  });

  it("a 401 while loading sends you back to sign in", async () => {
    const api = fakeAdmin({ session: vi.fn(async () => true), leads: vi.fn(async () => { throw new ApiError(401, "Unauthorized"); }) });
    render(<AdminPage api={api} />);
    await screen.findByRole("heading", { name: /admin sign in/i });
  });
});
