import { NextResponse } from "next/server";
import { DEMOS } from "../../../lib/demos";
import { dispatch } from "../../../lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// POST /api/demo?name=story|business|math|flow  -> replays a scripted board with animation delays
export async function POST(req: Request) {
  const name = new URL(req.url).searchParams.get("name") ?? "story";
  const demo = DEMOS[name];
  if (!demo) return NextResponse.json({ ok: false, error: "Unknown demo" }, { status: 404 });

  (async () => {
    for (const [action, args] of demo.steps) {
      try {
        dispatch(action, args ?? {});
      } catch {}
      await new Promise((r) => setTimeout(r, 900));
    }
  })();

  return NextResponse.json({ ok: true, steps: demo.steps.length });
}
