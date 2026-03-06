import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseRouteClient } from "@/lib/supabaseRouteClient";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const email =
    typeof (body as any)?.email === "string" ? (body as any).email.trim() : "";
  const password =
    typeof (body as any)?.password === "string" ? (body as any).password : "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Email and password are required." },
      { status: 400 }
    );
  }

  const response = NextResponse.json({ ok: true });
  let supabase;
  try {
    supabase = createSupabaseRouteClient(request, response);
  } catch {
    return NextResponse.json(
      { error: "Server auth is not configured." },
      { status: 500 }
    );
  }

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    const message =
      error.message === "Invalid login credentials"
        ? "Invalid email or password. Please check and try again, or use Forgot password."
        : error.message;
    return NextResponse.json({ error: message }, { status: 401 });
  }

  return response;
}

