# Fabula — say it messy, see it clearly

Explain anything out loud to **VoiceOS** — a movie, a business problem, a maths question, a plan — and Fabula draws the right board for it **live**, then flags what you missed.

| You explain… | Fabula builds… |
|---|---|
| A movie / story | 🎬 **Storyboard** — numbered panels, mood colours, characters |
| A business problem | 📉 **Problem map** — causes → problem → effects, plus fixes, with arrows |
| A maths question | ➗ **Step by step** — each step's working + highlighted answer |
| A process / plan | 🧭 **Process flow** — stages, owners, timing |

Every board has a **"What's missing"** panel: the agent flags skipped steps, missing causes, unclear motives and hidden assumptions.

> *Fabula* (narratology): the true underlying story, as opposed to the messy way it gets told.

---

## 1. Run the web app (2 min)

```bash
npm install
npm run dev          # http://localhost:3000
```

Open http://localhost:3000 and put it on the big screen.

## 2. Connect VoiceOS (2 min)

1. Sign up for VoiceOS with code **WESTERN**, install it, sign in.
2. VoiceOS → **Settings → Integrations → Custom Integrations → Add**
3. Name: `Fabula`
4. Launch command (use your real absolute path):

```
npx tsx /ABSOLUTE/PATH/TO/fabula/mcp/server.ts
```

   - Mac example: `npx tsx /Users/abhishek/fabula/mcp/server.ts`
   - Windows example: `npx tsx C:\Users\abhishek\fabula\mcp\server.ts`
   - If VoiceOS can't find `npx`, use the full path from `which npx` (Mac) / `where npx` (Windows).
5. Keep `npm run dev` running. Talk to VoiceOS: *"Fabula, let me explain the plot of Inception…"*

Optional: if the web app runs on another port/host, set env `FABULA_URL=http://localhost:3000`.

### Test without VoiceOS

```bash
npm run test:mcp     # launches the MCP server like VoiceOS does and draws a board
```

## 3. Backup demos (if Wi-Fi / mic dies)

Right sidebar → **Backup demos**: 🎬 Story · 📉 Business · ➗ Math · 🧭 Process. They replay through the exact same actions the voice agent uses, so they animate identically.

---

## MCP tools (what VoiceOS can call)

| Tool | Does |
|---|---|
| `start_board(title, type, summary?)` | New board: `storyboard` / `map` / `steps` / `flow` |
| `add_panel(title, caption, emoji?, characters?, mood?)` | Storyboard scene |
| `add_node(label, role, detail?)` | Map box: problem / cause / effect / fix / actor / idea |
| `connect(from, to, label?)` | Arrow between two boxes (matched by label) |
| `add_step(title, math?, explanation?)` | Worked-problem step |
| `set_answer(answer)` | Highlighted final answer |
| `add_stage(label, detail?, owner?)` | Process stage (auto-connected) |
| `flag_gap(text)` / `resolve_gap(ref)` | "What's missing" questions |
| `get_board()` | Board as text → "summarize this", "what am I missing?" |
| `set_summary`, `switch_board`, `remove_item` | Editing |

VoiceOS's own model turns your speech into these tool calls — no separate NLP pipeline needed.

## Architecture

```
You speak → VoiceOS (speech + reasoning) → Fabula MCP server (stdio)
          → POST /api/board (Next.js) → in-memory store → SSE /api/stream → live board in browser
```

---

## 2-minute pitch script

1. **Problem (20s):** "When you explain something complicated — a movie, a business problem, a maths question — it lives in your head as a mess. Whiteboards are slow, diagram tools need typing, and nobody tells you what you skipped."
2. **Demo 1 — Story (30s):** Explain a movie plot. Panels appear one by one.
3. **Demo 2 — Business (30s):** "Our café dies after 2 PM…" Causes, problem, effects and arrows draw themselves. The "What's missing" card lights up.
4. **Demo 3 — Maths (20s):** A word problem becomes worked steps and an answer.
5. **Close (20s):** "Same voice, four different kinds of thinking. Fabula picks the right picture and shows you the gaps. Students, founders, teachers, anyone who thinks out loud. *Say it messy. See it clearly.*"

**Tips:** Speak in short chunks and pause between ideas. Rehearse each demo 3× with VoiceOS before judging. Record a backup video.
