import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseRouteClient } from "@/lib/supabaseRouteClient";
import { REDIRECT_AFTER_AUTH, REDIRECT_AFTER_ERROR } from "@/lib/authRedirects";

export async function GET(request: NextRequest) {

  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  if (!code) {
    return NextResponse.redirect(new URL(REDIRECT_AFTER_ERROR, request.url));
  }

  const response = NextResponse.redirect(new URL(REDIRECT_AFTER_AUTH, request.url));

  let supabase;
  try {
    supabase = createSupabaseRouteClient(request, response);
  } catch {
    return NextResponse.redirect(new URL(REDIRECT_AFTER_ERROR, request.url));
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL(REDIRECT_AFTER_ERROR, request.url));
  }

  return response;
}

