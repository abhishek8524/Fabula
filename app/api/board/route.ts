import { NextResponse } from "next/server";
import { describeBoard, dispatchFrom, getState } from "../../../lib/store";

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
    return NextResponse.json({ ok: true, result });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message ?? String(e) }, { status: 400 });
  }
}
