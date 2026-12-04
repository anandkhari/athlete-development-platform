import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isProtectedPageRoute = createRouteMatcher([
  "/admin(.*)",
  "/super-admin(.*)",
  "/coach(.*)",
  "/onboarding(.*)",
]);

const isProtectedApiRoute = createRouteMatcher([
  "/api/admin(.*)",
  "/api/super-admin(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  const { pathname } = req.nextUrl;

  if (pathname === "/login") {
    return NextResponse.redirect(new URL("/sign-in", req.url));
  }
  if (pathname === "/signup") {
    return NextResponse.redirect(new URL("/register", req.url));
  }

  // Strictly block unauthenticated API calls with JSON 401
  if (isProtectedApiRoute(req)) {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required. Please sign in." },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  if (isProtectedPageRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
