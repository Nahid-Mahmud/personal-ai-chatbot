import { NextResponse, type NextRequest } from "next/server";

const privatePaths = ["/chat", "/contexts", "/notebooks", "/admin"];

/**
 * Sends guests from private pages to the login page.
 * Only checks that an auth cookie exists; each request validates auth with the backend.
 */
export function middleware(request: NextRequest) {
  if (request.cookies.has("access_token") || request.cookies.has("refresh_token")) {
    return NextResponse.next();
  }

  const { pathname, search } = request.nextUrl;
  const isPrivate = privatePaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  if (!isPrivate) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname + search);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Every page, but not the API and files such as images, scripts and icons.
  matcher: ["/((?!api/|_next/|.*\\.[^/]+$).*)"],
};
