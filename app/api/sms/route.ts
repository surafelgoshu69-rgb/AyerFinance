import { NextRequest, NextResponse } from "next/server";
import { parseBankSms } from "@/lib/sms-parser";
import { getSupabaseServerClient, ingestParsedSmsIntoSupabase } from "@/lib/supabase";

function getProvidedSecret(req: NextRequest): string | null {
  const headerSecret = req.headers.get("x-mizan-secret");
  if (headerSecret) return headerSecret;

  const auth = req.headers.get("authorization");
  if (auth?.toLowerCase().startsWith("bearer ")) {
    return auth.slice(7).trim();
  }

  return req.nextUrl.searchParams.get("secret");
}

async function extractWebhookPayload(req: NextRequest): Promise<{
  sms: string;
  sender?: string;
  receivedAt?: string;
  isOwnTransfer: boolean;
}> {
  const contentType = (req.headers.get("content-type") || "").toLowerCase();
  const rawBody = await req.text();

  if (contentType.includes("application/x-www-form-urlencoded")) {
    const params = new URLSearchParams(rawBody);
    return {
      sms: params.get("sms") ?? params.get("message") ?? "",
      sender: params.get("sender") ?? undefined,
      receivedAt: params.get("receivedAt") ?? undefined,
      isOwnTransfer: params.get("isOwnTransfer") === "true",
    };
  }

  if (contentType.includes("application/json") || rawBody.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(rawBody) as Record<string, unknown>;
      return {
        sms: String(parsed.sms ?? parsed.message ?? parsed.body ?? ""),
        sender: parsed.sender ? String(parsed.sender) : undefined,
        receivedAt: parsed.receivedAt ? String(parsed.receivedAt) : undefined,
        isOwnTransfer: Boolean(parsed.isOwnTransfer),
      };
    } catch {
      const match = rawBody.match(/"sms"\s*:\s*"([\s\S]*?)"\s*(?:,|})/);
      return {
        sms: match?.[1] ?? rawBody,
        isOwnTransfer: false,
      };
    }
  }

  const querySms = req.nextUrl.searchParams.get("sms");
  return {
    sms: querySms ?? rawBody,
    sender: req.nextUrl.searchParams.get("sender") ?? undefined,
    receivedAt: req.nextUrl.searchParams.get("receivedAt") ?? undefined,
    isOwnTransfer: false,
  };
}

export async function GET() {
  return NextResponse.json({ ok: true, service: "Mizan SMS Webhook Ready" });
}

export async function POST(req: NextRequest) {
  const expectedSecret = process.env.MIZAN_WEBHOOK_SECRET;
  const providedSecret = getProvidedSecret(req);

  if (!expectedSecret || providedSecret !== expectedSecret) {
    return NextResponse.json({ ok: false, error: "Unauthorized webhook request" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Supabase environment variables are not configured" },
      { status: 503 }
    );
  }

  const payload = await extractWebhookPayload(req);
  const parsedResult = parseBankSms(payload.sms, {
    sender: payload.sender,
    fallbackIso: payload.receivedAt || new Date().toISOString(),
  });

  if (!parsedResult.ok || !parsedResult.transaction) {
    return NextResponse.json({
      ok: true,
      status: "unrecognized",
      message: parsedResult.error,
    });
  }

  try {
    const outcome = await ingestParsedSmsIntoSupabase(
      supabase,
      parsedResult.transaction,
      payload.isOwnTransfer
    );

    return NextResponse.json({
      ok: true,
      status: outcome.status,
      refNo: parsedResult.transaction.refNo,
      bank: parsedResult.transaction.bank,
      transactionId: outcome.transaction?.id,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database write failed";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
