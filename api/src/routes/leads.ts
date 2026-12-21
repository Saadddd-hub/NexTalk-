import { BlazeError, type BlazeApp, type Handler } from "blazefw";
import type { Lead } from "../contract.js";
import { labelTranscript } from "../lib/label.js";
import { readJsonBody, validateMessages } from "../lib/validate.js";
import type { Env } from "../types/env.js";

// Fixed SQL strings only. User text always goes through .bind().
const INSERT_LEAD =
  "INSERT INTO leads (id, created_at, name, need, budget, timeline, label, reason, transcript_summary) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";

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
    // The caller only learns that the call was saved. Labels are for the admin page.
    res.json({ id: lead.id });
  });

}
