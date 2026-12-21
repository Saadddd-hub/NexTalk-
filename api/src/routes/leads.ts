import { BlazeError, type BlazeApp, type Handler } from "blazefw";
import { LIMITS, type Lead } from "../contract.js";
import { labelTranscript } from "../lib/label.js";
import { readJsonBody, validateMessages } from "../lib/validate.js";
import type { Env } from "../types/env.js";

// Fixed SQL strings only. User text always goes through .bind().
const INSERT_LEAD =
  "INSERT INTO leads (id, created_at, name, need, budget, timeline, label, reason, transcript_summary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
const LIST_LEADS =
  "SELECT id, created_at, name, need, budget, timeline, label, reason FROM leads ORDER BY created_at DESC LIMIT ?";

export function registerLeads(app: BlazeApp<Env>, limiter: Handler<Env>): void {
  app.post("/api/leads/finish", limiter, async (req, res) => {
    const messages = validateMessages(await readJsonBody(req));
    const callerText = messages.filter((m) => m.role === "user").map((m) => m.content).join(" ");
    if (!callerText) throw new BlazeError(422, "The call needs at least one caller message");

    const labelled = await labelTranscript(req.env.AI, messages);
    const lead: Lead = { id: crypto.randomUUID(), created_at: new Date().toISOString(), ...labelled };
    await req.env.DB.prepare(INSERT_LEAD)
      .bind(lead.id, lead.created_at, lead.name, lead.need, lead.budget, lead.timeline, lead.label, lead.reason, callerText.slice(0, 500))
      .run();
    res.json({ lead });
  });

  app.get("/api/leads", async (req, res) => {
    const { results } = await req.env.DB.prepare(LIST_LEADS).bind(LIMITS.maxLeads).all<Lead>();
    res.json({ leads: results });
  });
}
