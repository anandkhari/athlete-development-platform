import { NextResponse } from "next/server";
import {
  MGMT_COOKIE_NAME,
  createSessionToken,
  getSessionCookieOptions,
  isManagementAuthenticated,
  isPasscodeConfigured,
  verifyPasscode,
} from "@/lib/server/managementAuth";

export async function GET() {
  const authenticated = await isManagementAuthenticated();
  return NextResponse.json({
    authenticated,
    passcodeConfigured: isPasscodeConfigured(),
    geminiConfigured: Boolean((process.env.GEMINI_API_KEY || "").trim()),
  });
}

export async function POST(request) {
  try {
    if (!isPasscodeConfigured()) {
      return NextResponse.json(
        { error: "MANAGEMENT_PASSCODE is not configured on the server yet." },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const passcode = body?.passcode;

    if (!verifyPasscode(passcode)) {
      return NextResponse.json(
        { error: "Incorrect management passcode. Please try again." },
        { status: 401 }
      );
    }

    const token = createSessionToken();
    const res = NextResponse.json({ authenticated: true });
    res.cookies.set(MGMT_COOKIE_NAME, token, getSessionCookieOptions());
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Authentication failed." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(MGMT_COOKIE_NAME, "", {
    ...getSessionCookieOptions(),
    maxAge: 0,
  });
  return res;
}
