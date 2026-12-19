import { isBookingClickLog, logBookingClick } from "@/lib/dbService";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  if (!isBookingClickLog(payload)) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  await logBookingClick(payload);
  return NextResponse.json({ ok: true });
}
