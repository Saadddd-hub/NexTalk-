import { createNexTalkApp } from "./app.js";

const app = createNexTalkApp();

export default { fetch: app.fetch };
