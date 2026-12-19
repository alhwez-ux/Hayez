import { ImageResponse } from "next/og";
import { PwaMark } from "@/lib/pwa-mark";

export const runtime = "nodejs";

const SIZES = {
  "192": { size: 192, padding: 16 },
  "512": { size: 512, padding: 40 },
  maskable: { size: 512, padding: 96 },
} as const;

export async function GET(_request: Request, context: { params: Promise<{ size: string }> }) {
  const { size: key } = await context.params;
  const spec = SIZES[key as keyof typeof SIZES];
  if (!spec) return new Response("Not found", { status: 404 });

  return new ImageResponse(<PwaMark size={spec.size} padding={spec.padding} />, {
    width: spec.size,
    height: spec.size,
  });
}
