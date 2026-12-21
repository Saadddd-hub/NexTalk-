# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Caller (public):** a prospective client of a web agency who opens the page to talk to an AI receptionist by voice, or by typing when the mic is unavailable. Job: get quick answers about services, pricing, hours and timelines, and leave their need, budget and timeline for follow-up. Short, one-off sessions on a laptop or phone.
- **Admin (private, /admin):** the studio owner (Saad). Job: review the leads the agent captured, see which are HOT and which are BROWSING and why, then follow up.

## Product Purpose
NexTalk answers a business's questions from a small knowledge file (showing which source it used), asks exactly three qualifying questions in order (need, budget, timeline), speaks every reply, and on call end saves a labelled lead. Success: a caller finishes a call in under two minutes, and the admin sees a correctly labelled lead.

## Positioning
The agent shows its source for every answer and the qualifying order is guaranteed by code, not by the model.

## Operating Context
One Cloudflare Worker serves the page and the API. Chrome or Edge on Windows is the supported browser for voice. Demo content is fictional.

## Capabilities and Constraints
- Voice in/out uses the browser Web Speech API; typed input is always available.
- Leads are visible only on /admin behind a password. Callers never see lead labels.
- Dependency-free front end beyond React; plain CSS.
- Undecided: real phone-number calling (out of scope for V1).

## Brand Commitments
Brand name shown to callers: **Saad Builds**, working with **WEM Studios**. Greeting (verbatim, user-provided): "Thanks for calling Saad Builds working with WEM studios. How can I help you today?"

## Evidence on Hand
Demo knowledge file and 10-question eval results in `data/`. No testimonials or logos exist; none may be invented.

## Product Principles
1. Show the work: every answer names its source.
2. A caller is never trapped: typing always works.
3. Private data stays private: labels and leads live behind admin login.
4. Plain and honest: no invented claims, no fake proof.

## Accessibility & Inclusion
Keyboard operable, text contrast of at least 4.5:1, readable at 9:16 crops, reduced-motion respected.

<!-- Facts above were inferred from the brief and the existing repo, not interviewed (no answer round was run); marked as such per init.md. -->
