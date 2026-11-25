import { NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";

/**
 * POST /api/auth/password-login
 * Verifies Email + Password directly on the backend via Clerk's Admin SDK and issues a
 * server-trusted Sign-In Token (ticket). This allows shared accounts to log in from any
 * new device or browser immediately WITHOUT triggering Clerk's "new device" Email OTP.
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Please enter both your email address and password." },
        { status: 400 }
      );
    }

    const client = await clerkClient();

    // 1. Find the user by email address
    const userList = await client.users.getUserList({
      emailAddress: [email],
      limit: 5,
    });
    const users = Array.isArray(userList) ? userList : userList?.data || [];

    if (users.length === 0) {
      return NextResponse.json(
        { error: "Invalid email address or password." },
        { status: 401 }
      );
    }

    const user = users[0];

    // 2. Verify the password using Clerk Backend API
    try {
      const verification = await client.users.verifyPassword({
        userId: user.id,
        password,
      });

      if (!verification?.verified) {
        return NextResponse.json(
          { error: "Invalid email address or password." },
          { status: 401 }
        );
      }
    } catch (_) {
      return NextResponse.json(
        { error: "Invalid email address or password." },
        { status: 401 }
      );
    }

    // 3. Create a one-time server-trusted Sign-In Token (bypasses Client Trust new-device OTP)
    const tokenRes = await client.signInTokens.createSignInToken({
      userId: user.id,
      expiresInSeconds: 120,
    });

    const role = user.publicMetadata?.role || "school_admin";
    const schoolId = user.publicMetadata?.school_id || null;

    let redirectUrl = "/admin";
    if (role === "coach") {
      redirectUrl = "/coach";
    } else if (!schoolId && role !== "super_admin") {
      redirectUrl = "/onboarding";
    }

    return NextResponse.json({
      success: true,
      ticket: tokenRes.token,
      redirectUrl,
      role,
    });
  } catch (err) {
    const msg =
      err?.errors?.[0]?.longMessage ||
      err?.errors?.[0]?.message ||
      err?.message ||
      "Sign-in failed. Please try again.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
