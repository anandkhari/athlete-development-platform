import { NextResponse } from "next/server";
import { isManagementAuthenticated } from "@/lib/server/managementAuth";
import { getManagementSnapshot } from "@/lib/server/managementContext";

const GEMINI_MODEL = (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite").trim();

export async function GET(request) {
  try {
    const authed = await isManagementAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Management passcode required." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const forceRefresh = searchParams.get("refresh") === "1";
    const snapshot = await getManagementSnapshot({ forceRefresh });

    return NextResponse.json({
      generatedAt: snapshot.generatedAt,
      institution: snapshot.institution,
      kpis: snapshot.kpis,
      proactiveSignals: snapshot.proactiveSignals,
      geminiConfigured: Boolean((process.env.GEMINI_API_KEY || "").trim()),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to load management snapshot." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const authed = await isManagementAuthenticated();
    if (!authed) {
      return NextResponse.json({ error: "Management passcode required." }, { status: 401 });
    }

    const apiKey = (process.env.GEMINI_API_KEY || "").trim();
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "GEMINI_API_KEY is not set yet. Add GEMINI_API_KEY to .env.local (and Vercel Environment Variables) to activate AI insights.",
        },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
    const forceRefresh = Boolean(body?.forceRefresh);

    const trimmedMessages = rawMessages
      .filter((m) => m && typeof m.content === "string" && m.content.trim().length > 0)
      .slice(-12);

    if (trimmedMessages.length === 0) {
      return NextResponse.json({ error: "Please enter a question." }, { status: 400 });
    }

    const snapshot = await getManagementSnapshot({ forceRefresh });

    const systemInstruction = [
      "You are the Executive Business & Operations Advisor for Little India Public School — LIPS Sports Academy.",
      "You are speaking directly with school/academy management (directors, principal, trustees).",
      "",
      "STRICT DATA GROUNDING RULES:",
      "1. Base every fact, count, student name, attendance %, and rupee figure STRICTLY on the LIVE SUPABASE SNAPSHOT JSON below.",
      "2. NEVER invent facility details, expenses, coach salaries, or numbers that are not present in the JSON. If a projection requires a figure not in the database (such as coach pay per session or facility rent), explicitly state what is missing and ask management to provide it or clearly label your assumption.",
      "3. TIME & DUE-DATE AWARENESS: Always check `today` and `dueDate` in the snapshot. NEVER call `upcomingCurrentMonthDue` (current-month bills whose due date has not passed yet) 'defaults', 'overdue', or a 'severe bottleneck'. Always separate true `overduePastMonths` from `upcomingCurrentMonthDue` clearly.",
      "4. All data is read-only. You cannot modify the database.",
      "5. Format currency in Indian Rupees (₹) with Indian comma grouping (e.g., ₹1,05,000).",
      "6. Be concise, sharp, and executive-ready: use clean bullet points and compact Markdown tables where helpful.",
      "7. PROACTIVE SUGGESTIONS: After directly answering management's question, always include a brief 'Recommended Next Moves' section with 2–3 concrete, data-backed business or operational actions derived from the live numbers.",
      "",
      `LIVE SUPABASE SNAPSHOT (generated at ${snapshot.generatedAt}):`,
      JSON.stringify(snapshot.aiContext),
    ].join("\n");

    const contents = trimmedMessages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content.trim() }],
    }));

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:streamGenerateContent?alt=sse&key=${encodeURIComponent(
      apiKey
    )}`;

    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: request.signal,
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstruction }],
        },
        contents,
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 1600,
        },
      }),
    });

    if (!geminiRes.ok || !geminiRes.body) {
      const geminiJson = await geminiRes.json().catch(() => ({}));
      const apiMsg =
        geminiJson?.error?.message || `Gemini API returned status ${geminiRes.status}`;
      return NextResponse.json({ error: apiMsg }, { status: 502 });
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const reader = geminiRes.body.getReader();

    const stream = new ReadableStream({
      async start(controller) {
        let buffer = "";
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() || "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;
              const payload = trimmed.slice(5).trim();
              if (!payload || payload === "[DONE]") continue;
              try {
                const parsed = JSON.parse(payload);
                const text =
                  parsed?.candidates?.[0]?.content?.parts
                    ?.map((p) => p.text || "")
                    .join("") || "";
                if (text) {
                  controller.enqueue(encoder.encode(text));
                }
              } catch {
                // Ignore partial/malformed SSE frames
              }
            }
          }
        } catch (err) {
          if (err?.name !== "AbortError") {
            controller.error(err);
            return;
          }
        } finally {
          reader.releaseLock();
          controller.close();
        }
      },
      cancel() {
        reader.cancel().catch(() => {});
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Generated-At": snapshot.generatedAt,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to generate AI insight." },
      { status: 500 }
    );
  }
}
