import { useCallback, useEffect, useMemo, useState } from "react";
import type { Lead } from "../../api/src/contract";
import { ApiError, adminApi as realAdminApi, type AdminApi } from "./api";
import { Brand, LeadBadge } from "./components";
import { LockIcon, LogoutIcon, RefreshIcon } from "./icons";

type Filter = "ALL" | Lead["label"];

function loginMessage(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 401) return "Wrong password. Try again.";
    if (e.status === 429) return "Too many attempts. Wait a minute and try again.";
    if (e.status === 503) return "Admin is not set up yet. Set the ADMIN_PASSWORD secret on the Worker.";
    return e.message;
  }
  return "Something went wrong. Try again.";
}

function LoginForm({ api, onDone }: { api: AdminApi; onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.login(password);
      setPassword("");
      onDone();
    } catch (err) {
      setError(loginMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login-wrap">
      <form className="card login" onSubmit={submit}>
        <span className="login-icon">
          <LockIcon />
        </span>
        <h1>Admin sign in</h1>
        <p className="muted">Leads are private. Enter the admin password to view them.</p>
        <label htmlFor="admin-password">Password</label>
        <input
          id="admin-password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          autoFocus
          maxLength={200}
        />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary" disabled={!password || busy}>
          {busy ? "Signing in..." : "Sign in"}
        </button>
        <a className="muted small" href="/">
          Back to the call page
        </a>
      </form>
    </main>
  );
}

const fmt = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Dashboard({ api, onLogout }: { api: AdminApi; onLogout: () => void }) {
  const [leads, setLeads] = useState<Lead[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("ALL");

  const load = useCallback(async () => {
    setError(null);
    try {
      setLeads(await api.leads());
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return onLogout();
      setError(e instanceof Error ? e.message : "Could not load leads.");
      setLeads((prev) => prev ?? []);
    }
  }, [api, onLogout]);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const all = leads ?? [];
    return { ALL: all.length, HOT: all.filter((l) => l.label === "HOT").length, BROWSING: all.filter((l) => l.label === "BROWSING").length };
  }, [leads]);
  const shown = (leads ?? []).filter((l) => filter === "ALL" || l.label === filter);

  const signOut = async () => {
    try {
      await api.logout();
    } finally {
      onLogout();
    }
  };

  return (
    <div className="page">
      <header className="topbar">
        <Brand />
        <div className="topbar-actions">
          <a className="topbar-link" href="/">
            Call page
          </a>
          <button type="button" className="btn btn-small" onClick={signOut}>
            <LogoutIcon /> Sign out
          </button>
        </div>
      </header>

      <main className="admin">
        <div className="admin-head">
          <div>
            <h1>Leads</h1>
            <p className="muted">Captured when a call ends. Newest first, up to 50.</p>
          </div>
          <button type="button" className="btn btn-small" onClick={() => void load()}>
            <RefreshIcon /> Refresh
          </button>
        </div>

        <div className="filters" role="group" aria-label="Filter leads">
          {(["ALL", "HOT", "BROWSING"] as const).map((f) => (
            <button key={f} type="button" className="filter" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f === "ALL" ? "All" : f === "HOT" ? "Hot" : "Browsing"} <span className="count">{counts[f]}</span>
            </button>
          ))}
        </div>

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <div className="card table-card">
          {leads === null ? (
            <div className="skeleton" aria-busy="true" aria-label="Loading leads">
              <i />
              <i />
              <i />
            </div>
          ) : shown.length === 0 ? (
            <p className="empty">
              {leads.length === 0 ? "No leads yet. A lead appears here when a call ends." : "No leads match this filter."}
            </p>
          ) : (
            <table className="leads">
              <thead>
                <tr>
                  <th scope="col">Lead</th>
                  <th scope="col">Label</th>
                  <th scope="col">Need</th>
                  <th scope="col">Budget</th>
                  <th scope="col">Timeline</th>
                  <th scope="col">Why</th>
                  <th scope="col">Received</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((l) => (
                  <tr key={l.id}>
                    <td data-label="Lead">{l.name ?? "Unnamed caller"}</td>
                    <td data-label="Label">
                      <LeadBadge label={l.label} />
                    </td>
                    <td data-label="Need">{l.need}</td>
                    <td data-label="Budget">{l.budget}</td>
                    <td data-label="Timeline">{l.timeline}</td>
                    <td data-label="Why">{l.reason}</td>
                    <td data-label="Received" className="nowrap">
                      {fmt(l.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}

export function AdminPage({ api = realAdminApi }: { api?: AdminApi }) {
  const [state, setState] = useState<"checking" | "out" | "in">("checking");

  useEffect(() => {
    let live = true;
    api
      .session()
      .then((ok) => live && setState(ok ? "in" : "out"))
      .catch(() => live && setState("out"));
    return () => {
      live = false;
    };
  }, [api]);

  const out = useCallback(() => setState("out"), []);

  if (state === "checking") return <p className="checking" role="status">Checking your session...</p>;
  if (state === "out") return <LoginForm api={api} onDone={() => setState("in")} />;
  return <Dashboard api={api} onLogout={out} />;
}
