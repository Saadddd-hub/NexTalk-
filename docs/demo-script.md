# NexTalk demo script (WEM Studios, info from wemstudios.in)

Record in Chrome or Edge at about 540 x 960 (9:16 crop). Warm-up first: send one throwaway message so the search index is built, then end that call. Check the Cloudflare dashboard for free Neurons before recording.

The agent always follows this order: it answers your question, then asks **need**, then **budget**, then **timeline**, then closes by itself. Say one line per turn.

## Call A: HOT (clear need, budget, launch in 4 weeks)

| Turn | You say | Agent does |
|---|---|---|
| 1 | "Hi, how much is your standard website plan?" | Answers 14,999 rupees (source: Website Pricing). Asks what you want to build. |
| 2 | "I need a website for my candle business." | Short reply, then asks your budget. |
| 3 | "About twenty thousand rupees." | Short reply, then asks your timeline. |
| 4 | "I would like to launch in four weeks." | Says goodbye and the call ends by itself. Lead appears as **HOT**. |

## Call B: BROWSING (just looking, no budget, maybe next year)

| Turn | You say | Agent does |
|---|---|---|
| 1 | "Hi, what services do you offer?" | Lists web, mobile, AI and more (source: Services). Asks what you want to build. |
| 2 | "I am just looking around at ideas for now." | Short reply, then asks your budget. |
| 3 | "I do not really have a budget yet." | Short reply, then asks your timeline. |
| 4 | "Maybe next year." | Closes. Lead appears as **BROWSING**. |

If the microphone misbehaves, type the same lines in the text box. Both calls work the same way.

## Shot list (9:16)
1. Empty page, press Start call. Greeting is spoken and shown.
2. Say the first line. Show the live partial transcript turning final.
3. Cut to the **Answer source** panel: the used chunk is highlighted, with the search type and reply time.
4. The budget question and the timeline question being asked (point at the transcript).
5. The speaking indicator animating while the agent talks.
6. Call A ends: the lead card turns **HOT** in the Leads list.
7. Start a new call, run Call B, the second lead appears as **BROWSING**.
8. End card: the eval numbers from `data/eval/results.md` and "Rebuilt in public. Follow SAAD BUILDS."
