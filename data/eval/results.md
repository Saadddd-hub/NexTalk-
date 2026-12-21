# NexTalk eval results

Run: 2026-12-21T13:27:25.048Z against https://nextalk-api.reach2saadddd.workers.dev. Models: chat @cf/ibm-granite/granite-4.0-h-micro, embed @cf/baai/bge-base-en-v1.5.
Latency is wall-clock time for one POST /api/chat from the eval script (local dev server, remote Workers AI). The warm-up request that builds the search index is not counted.
Numbers are reported as measured, not tuned for the run.

- Answer accuracy (all expected facts present in reply): **10/10**
- Retrieval top-1 hit (expected chunk first): **9/10**
- Latency median: **1271 ms**, p90: **1821 ms**

| # | Question | Answer | Chunk | Top chunk | Search | Latency ms | Server ms | Reply |
|---|---|---|---|---|---|---|---|---|
| 1 | What are your opening hours? | pass | hit | hours | vector | 1550 | 1308 | We're open Monday to Friday, 9 AM to 6 PM Brightwater time. What kind of website or project are you looking to build? |
| 2 | How much does a brochure website cost? | pass | hit | pricing | vector | 1043 | 790 | A brochure website starts at 2,500 dollars. What kind of website or project are you looking to build? |
| 3 | How long does an online shop take to build? | pass | hit | process-and-timelines | vector | 1109 | 855 | An online shop typically takes 6 to 10 weeks to build. What kind of website or project are you looking to build? |
| 4 | How much deposit do you ask for? | pass | hit | payment | vector | 1271 | 1028 | We ask for a 40 percent deposit to start the project. What kind of website or project are you looking to build? |
| 5 | What services do you offer? | pass | hit | services | vector | 1271 | 1047 | We offer website design and build, online shops, web apps, and care plans. What kind of website or project are you looking to build? |
| 6 | Do you do logo design? | pass | miss | faqs | vector | 949 | 717 | We do not offer logo design. What kind of website or project are you looking to build? |
| 7 | What is your email address? | pass | hit | contact | vector | 1821 | 1607 | You can email us at hello@lumenlane.example. What kind of website or project are you looking to build? |
| 8 | Who owns the website after it is built? | pass | hit | faqs | vector | 2047 | 1803 | You own everything once the final payment is made. What kind of website or project are you looking to build? |
| 9 | Can you rush a project? | pass | hit | process-and-timelines | vector | 1328 | 1110 | We can rush a project for an extra 20 percent fee. What kind of website or project are you looking to build? |
| 10 | How much is a care plan per month? | pass | hit | pricing | vector | 1036 | 781 | A care plan costs 150 dollars per month. What kind of website or project are you looking to build? |
