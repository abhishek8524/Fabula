# Fabula for VoiceOS

This folder is a VoiceOS integration. It lets the VoiceOS agent draw on Fabula boards by voice.

## Install

1. Start the Fabula app: `npm run build && npm start` in the `fabula` folder, then open http://localhost:3000.
2. In VoiceOS, go to **Settings → Agent Mode → Integrations → Install from folder**, and pick this `voiceos` folder.
3. Use your VoiceOS **Agent** shortcut and say: *"Fabula, let me explain the plot of Inception…"*

After you edit anything in this folder, click **Reload** on the integration in VoiceOS.

## Files

| File | What it is |
|---|---|
| `voiceos.integration.json` | The manifest: 15 tools, notch cards, "Fabula" speech hint, `FABULA_URL` setting |
| `server.mjs` | MCP server with no dependencies (only Node 18+). Forwards each tool call to the Fabula app and returns a notch card. |
| `instructions.json` | How the agent should pick board types and break speech into pieces |
| `verify.mjs` | Checks the manifest and runs a real MCP session like VoiceOS does: `node voiceos/verify.mjs` |

## Node path

`runtime.command` is `/opt/homebrew/bin/node`, which is Node from Homebrew on Apple Silicon Macs.
Mac apps don't get your Terminal's PATH, so a full path is needed. On another Mac, run `which node`
and put that path in `voiceos.integration.json`. Then run `node voiceos/verify.mjs` to check it.

## Not working?

- **"The Fabula app isn't running"**: start it with `npm start`.
- **Tools don't show up**: open the integration in VoiceOS and click **Reload**, then run `node voiceos/verify.mjs`.
- **Every action asks for approval**: turn off **Asks first** for Fabula's actions on its VoiceOS detail page.
