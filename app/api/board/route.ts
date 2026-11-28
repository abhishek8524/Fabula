import { NextResponse } from "next/server";
import { brainInfo, forget, hear } from "../../../lib/brain";
import { describeBoard, dispatchFrom, getState, setBrainStatus } from "../../../lib/store";

// Show on screen whether Fabula's own AI has a key.
setBrainStatus(brainInfo());

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// GET /api/board            -> full JSON state
// GET /api/board?format=text -> plain-text description (used by the voice agent)
export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get("format") === "text") {
    return new NextResponse(describeBoard(), { headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  return NextResponse.json(getState());
}

// POST /api/board { action, args }
export async function POST(req: Request) {
  try {
    const { action, args } = await req.json();
    const result = dispatchFrom(req.headers.get("x-fabula-source"), action, args ?? {});
    // Built-in engine: every finished sentence from the browser microphone goes to Fabula's AI.
    if (action === "caption" && args?.final !== false && args?.source === "browser" && getState().settings.engine === "builtin") hear(String(args.text ?? ""));
    if (action === "listen" && (args?.cmd === "pause" || args?.cmd === "stop")) forget();
    return NextResponse.json({ ok: true, result });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message ?? String(e) }, { status: 400 });
  }
}
