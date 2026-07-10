import { NextRequest, NextResponse } from "next/server";

// Edge middleware only checks whether a session cookie is present, for fast
// redirects. The actual signature verification happens server-side (Node
// runtime) in each protected page via lib/session.ts, since HMAC verification
// there uses Node's crypto module which isn't available on the Edge runtime.

export function middleware(req: NextRequest) {
  const hasSession = req.cookies.has("sbi_session");
  const { pathname } = req.nextUrl;

  const isProtected = pathname.startsWith("/employee") || pathname.startsWith("/admin");

  if (isProtected && !hasSession) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  if (pathname === "/login" && hasSession) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/employee/:path*", "/admin/:path*", "/login"],
};
