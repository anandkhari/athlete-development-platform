import { NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";

/**
 * Ensures all email addresses on a Clerk user record are marked verified: true
 * so Google OAuth and Clerk Sign-In never throw "That email address is taken".
 */
async function ensureClerkEmailsVerified(client, clerkUser) {
  let repairedCount = 0;
  if (!client || !clerkUser?.emailAddresses) return repairedCount;
  for (const emailObj of clerkUser.emailAddresses) {
    if (emailObj?.id && emailObj?.verification?.status !== "verified") {
      try {
        await client.emailAddresses.updateEmailAddress(emailObj.id, {
          verified: true,
          primary: emailObj.id === clerkUser.primaryEmailAddressId || true,
        });
        repairedCount++;
      } catch (_) {}
    }
  }
  return repairedCount;
}

/**
 * GET /api/auth/password-login
 * Background health check that marks any unverified Clerk email addresses as verified: true
 * so Google Sign-In and Clerk Sign-In never fail with "That email address is taken".
 */
export async function GET() {
  try {
    const client = await clerkClient();
    const res = await client.users.getUserList({ limit: 100 });
    const users = Array.isArray(res) ? res : res?.data || [];
    let repaired = 0;

    for (const u of users) {
      repaired += await ensureClerkEmailsVerified(client, u);
    }

    return NextResponse.json({
      success: true,
      checkedUsers: users.length,
      repairedEmails: repaired,
    });
  } catch (err) {
    return NextResponse.json({ success: false, error: err?.message }, { status: 500 });
  }
}

/**
 * POST /api/auth/password-login
 * Handles both:
 * 1. Direct Sign-In (mode: "login") — Verifies Email + Password and issues a server-trusted Sign-In Ticket (no OTP).
 * 2. Smart Sign-Up / Auto-Login (mode: "signup") —
 *    - If the email DOES NOT exist yet: creates the Clerk account with the given password and issues a Sign-In Ticket (no OTP).
 *    - If the email ALREADY exists: verifies the password and automatically logs the user in instead of throwing "That email address is taken"!
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const mode = body.mode || "login"; // 'login' | 'signup'
    const name = (body.name || "").trim();
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Please enter both your email address and password." },
        { status: 400 }
      );
    }

    if (mode === "signup" && password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    const client = await clerkClient();

    // 1. Check if a user with this email already exists in Clerk
    const userList = await client.users.getUserList({
      emailAddress: [email],
      limit: 5,
    });
    const users = Array.isArray(userList) ? userList : userList?.data || [];

    let user = users[0] || null;

    if (user) {
      // Ensure their email is marked verified: true in Clerk immediately
      await ensureClerkEmailsVerified(client, user);

      // Verify their password so they can log in seamlessly
      try {
        const verification = await client.users.verifyPassword({
          userId: user.id,
          password,
        });

        if (!verification?.verified) {
          return NextResponse.json(
            {
              error:
                mode === "signup"
                  ? "An account with this email already exists, and the password entered does not match. Please enter your existing password to log in."
                  : "Invalid email address or password.",
            },
            { status: 401 }
          );
        }
      } catch (_) {
        return NextResponse.json(
          {
            error:
              mode === "signup"
                ? "An account with this email already exists, and the password entered does not match. Please enter your existing password to log in."
                : "Invalid email address or password.",
          },
          { status: 401 }
        );
      }
    } else {
      // User does NOT exist yet
      if (mode !== "signup") {
        return NextResponse.json(
          { error: "No account found with this email. Please click Sign Up to create one." },
          { status: 401 }
        );
      }

      // Create the new Clerk user directly on the server (bypasses email OTP verification)
      const nameParts = (name || email.split("@")[0]).split(/\s+/);
      const firstName = nameParts[0] || "User";
      const lastName = nameParts.slice(1).join(" ") || "";

      try {
        user = await client.users.createUser({
          emailAddress: [email],
          firstName,
          lastName,
          password,
          publicMetadata: {},
        });
        await ensureClerkEmailsVerified(client, user);
      } catch (createErr) {
        const clerkMsg =
          createErr?.errors?.[0]?.longMessage ||
          createErr?.errors?.[0]?.message ||
          createErr?.message ||
          "Could not create account. Please try a stronger password (8+ characters).";
        return NextResponse.json({ error: clerkMsg }, { status: 400 });
      }
    }

    // 3. Create a one-time server-trusted Sign-In Token (bypasses Client Trust new-device OTP)
    const tokenRes = await client.signInTokens.createSignInToken({
      userId: user.id,
      expiresInSeconds: 120,
    });

    const role = user.publicMetadata?.role || null;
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
      role: role || "school_admin",
      wasExistingUser: users.length > 0,
    });
  } catch (err) {
    const msg =
      err?.errors?.[0]?.longMessage ||
      err?.errors?.[0]?.message ||
      err?.message ||
      "Authentication failed. Please try again.";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
