import { NextResponse } from "next/server";

/**
 * Dev-only route for Supabase connectivity checks.
 * Returns 404 in production so it is not exposed.
 */
export async function GET() {
  if (process.env.NEXT_PUBLIC_APP_ENV === "production") {
    return new NextResponse(null, { status: 404 });
  }
  return NextResponse.json({ ok: true, env: process.env.NEXT_PUBLIC_APP_ENV });
}
