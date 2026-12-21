# NexTalk eval results

Run: 2026-12-21T14:41:32.448Z against https://nextalk.reach2saadddd.workers.dev. Models: chat @cf/ibm-granite/granite-4.0-h-micro, embed @cf/baai/bge-base-en-v1.5.
Latency is wall-clock time for one POST /api/chat from the eval script (local dev server, remote Workers AI). The warm-up request that builds the search index is not counted.
Numbers are reported as measured, not tuned for the run.

- Answer accuracy (all expected facts present in reply): **9/10**
- Retrieval top-1 hit (expected chunk first): **8/10**
- Latency median: **1453 ms**, p90: **2098 ms**

| # | Question | Answer | Chunk | Top chunk | Search | Latency ms | Server ms | Reply |
|---|---|---|---|---|---|---|---|---|
| 1 | What are your opening hours? | pass | hit | hours | vector | 2278 | 1495 | We don't have fixed opening hours. Messages usually get a reply within 24 hours. What kind of website or project are you looking to build? |
| 2 | How much does the basic website plan cost? | pass | hit | website-pricing | vector | 1176 | 900 | The basic website plan costs 9,999 Indian rupees. What kind of website or project are you looking to build? |
| 3 | How much is the standard website plan? | pass | hit | website-pricing | vector | 2013 | 1804 | The standard website plan is 14,999 Indian rupees. What kind of website or project are you looking to build? |
| 4 | How much is the premium social media plan per month? | pass | miss | social-media-pricing-2 | vector | 1202 | 970 | The Premium plan is 12,499 rupees a month. What kind of website or project are you looking to build? |
| 5 | What services do you offer? | pass | hit | services | vector | 2098 | 1881 | We offer web development, mobile app development, UI and UX design, branding, AI and automation, WhatsApp Cloud API solutions, social media  |
| 6 | Where is your office? | pass | hit | contact | vector | 2031 | 1811 | Our office is at Flat A9, 4th Floor, A Wing, Peace Residency, Jalan Nagar, Nagar Road, Aurangabad, Maharashtra 431001, India. What kind of w |
| 7 | What is your email address? | pass | hit | contact | vector | 1579 | 1344 | You can email us at hello@wemstudios.in. What kind of website or project are you looking to build? |
| 8 | How many pages does the professional website plan include? | pass | hit | website-pricing | vector | 1241 | 1006 | The professional website plan includes up to 18 pages. What kind of website or project are you looking to build? |
| 9 | How many years of experience do you have? | FAIL | miss | careers | vector | 1323 | 1068 | Our interns don't need prior experience; we're looking for motivated individuals eager to learn. What kind of website or project are you loo |
| 10 | Do you have any internships open? | pass | hit | careers | vector | 1453 | 1193 | Yes, we have internships open for Social Media Manager, Backend Developer with Node.js, and Graphic Designer. What kind of website or projec |
