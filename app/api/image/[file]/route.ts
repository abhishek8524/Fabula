import { promises as fs } from "fs";
import path from "path";
import { IMAGE_DIR } from "../../../../lib/images";

export const runtime = "nodejs";

// GET /api/image/<id>.png|jpg -> a picture Fabula generated (stored in data/images/)
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!/^[a-z0-9]+\.(png|jpg)$/.test(file)) return new Response("Not found", { status: 404 });
  try {
    const bytes = await fs.readFile(path.join(IMAGE_DIR, file));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "content-type": file.endsWith(".png") ? "image/png" : "image/jpeg",
        "cache-control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
