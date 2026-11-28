import { networkInterfaces } from "os";
import QRCode from "qrcode";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The laptop's Wi-Fi address, so phones on the same network can open the audience view.
function lanAddress() {
  for (const list of Object.values(networkInterfaces()))
    for (const a of list ?? []) if (a.family === "IPv4" && !a.internal && !a.address.startsWith("169.254")) return a.address;
  return "localhost";
}

// GET /api/share?path=/audience -> { url, qr: "<svg…>" }
export async function GET(req: Request) {
  const u = new URL(req.url);
  const p = u.searchParams.get("path") || "/audience";
  const url = `http://${lanAddress()}:${u.port || "3000"}${p.startsWith("/") ? p : `/${p}`}`;
  const qr = await QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#15171e", light: "#ffffff" } });
  return NextResponse.json({ url, qr });
}
