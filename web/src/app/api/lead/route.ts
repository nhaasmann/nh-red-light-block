import { NextRequest, NextResponse } from "next/server";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const CONSENT_VERSION = "v1-2026-12";
const CONSENT_TEXT =
  "Ich möchte den kostenlosen Download-Link für NH Lichtschutz einmalig per E-Mail erhalten (kein Newsletter) und stimme der Verarbeitung gemäß Datenschutzhinweis zu.";

const ipHits = new Map<string, { count: number; resetAt: number }>();
const emailCooldown = new Map<string, number>();

function pruneMaps(now: number) {
  if (ipHits.size > 500) {
    for (const [k, v] of ipHits) if (now > v.resetAt) ipHits.delete(k);
  }
  if (emailCooldown.size > 500) {
    for (const [k, exp] of emailCooldown) if (now > exp) emailCooldown.delete(k);
  }
}

function checkRateLimits(ip: string, email: string): string | null {
  const now = Date.now();
  pruneMaps(now);

  const ipEntry = ipHits.get(ip);
  if (!ipEntry || now > ipEntry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + 60_000 });
  } else {
    ipEntry.count += 1;
    if (ipEntry.count > 8) return "Zu viele Anfragen. Bitte versuche es in einer Minute erneut.";
  }

  const nextAllowed = emailCooldown.get(email);
  if (nextAllowed && now < nextAllowed) {
    return "Für diese E-Mail-Adresse wurde gerade schon ein Link angefordert. Bitte prüfe dein Postfach.";
  }
  emailCooldown.set(email, now + 10 * 60_000);
  return null;
}

function resolveAbsoluteDownloadUrl(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_LICHTSCHUTZ_DMG_URL?.trim();
  const base = process.env.NEXT_PUBLIC_SITE_URL?.trim() || req.nextUrl.origin || "https://lichtschutz.nickhaasmann.com";
  const target = configured && !/github\.(com|io)/i.test(configured) ? configured : "/downloads/NH-Lichtschutz.dmg";
  return new URL(target, base).toString();
}

function buildDownloadEmailHtml(firstName: string | null, absoluteDownloadUrl: string): string {
  const greeting = firstName ? `Hallo ${firstName.replace(/[<>&"]/g, "")},` : "Hallo,";
  return `<!doctype html>
<html lang="de">
<body style="margin:0;padding:32px 16px;background:#DDE3E9;font-family:-apple-system,BlinkMacSystemFont,'Inter',Arial,sans-serif;color:#0E1114;">
  <div style="max-width:520px;margin:0 auto;background:#FBFCFE;border-radius:20px;padding:32px;border:1px solid rgba(14,17,20,0.08);">
    <p style="margin:0 0 12px;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#434A54;font-family:monospace;">NH · NICK HAASMANN</p>
    <h1 style="margin:0 0 14px;font-family:Georgia,serif;font-weight:400;font-size:30px;line-height:1.1;color:#0E1114;">Dein Download für NH Lichtschutz</h1>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#434A54;">${greeting}</p>
    <p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:#434A54;">hier ist dein einmaliger Download-Link für <strong>NH Lichtschutz</strong> (macOS 14 oder neuer, Apple Silicon &amp; Intel). Alles läuft lokal auf deinem Mac.</p>
    <p style="margin:0 0 24px;">
      <a href="${absoluteDownloadUrl}" style="display:inline-block;padding:13px 22px;border-radius:999px;background:#1E2226;color:#F4F5F6;text-decoration:none;font-weight:500;font-size:15px;">NH Lichtschutz für Mac laden (.dmg)</a>
    </p>
    <p style="margin:0 0 8px;font-size:13px;line-height:1.5;color:#434A54;"><strong>Kurzstart:</strong> DMG öffnen und NH Lichtschutz in deinen Ordner <em>Programme</em> ziehen.</p>
    <hr style="border:0;border-top:1px solid #E3E7EB;margin:22px 0;" />
    <p style="margin:0;font-size:12px;color:#5F6770;">Nick Haasmann · lichtschutz.nickhaasmann.com</p>
  </div>
</body>
</html>`;
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }

  // Honeypot field for bots
  if (typeof body.company === "string" && body.company.trim().length > 0) {
    return NextResponse.json({ ok: true, mode: "dry-run" });
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const firstName = typeof body.firstName === "string" ? body.firstName.trim().slice(0, 80) || null : null;
  const consent = body.consent === true;
  const utmSource = typeof body.utmSource === "string" ? body.utmSource.trim().slice(0, 100) || null : null;
  const utmCampaign = typeof body.utmCampaign === "string" ? body.utmCampaign.trim().slice(0, 100) || null : null;

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: "Bitte gib eine gültige E-Mail-Adresse ein.", field: "email" }, { status: 400 });
  }
  if (!consent) {
    return NextResponse.json({ error: "Bitte bestätige die Datenschutz-Einwilligung.", field: "consent" }, { status: 400 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limitErr = checkRateLimits(ip, email);
  if (limitErr) {
    return NextResponse.json({ error: limitErr }, { status: 429 });
  }

  const sendEnabled = process.env.RESEND_SEND_ENABLED === "true";
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (sendEnabled && (!supabaseUrl || !supabaseKey)) {
    return NextResponse.json({ error: "Speicher-Konfiguration unvollständig. Bitte später erneut versuchen." }, { status: 503 });
  }

  if (supabaseUrl && supabaseKey) {
    try {
      const dbRes = await fetch(`${supabaseUrl}/rest/v1/lead_magnet_downloads`, {
        method: "POST",
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({
          email,
          first_name: firstName,
          magnet_key: "nh-lichtschutz",
          consent_version: CONSENT_VERSION,
          consent_text: CONSENT_TEXT,
          utm_source: utmSource,
          utm_campaign: utmCampaign,
        }),
      });
      if (!dbRes.ok) {
        return NextResponse.json({ error: "Anfrage konnte nicht gespeichert werden. Bitte versuche es gleich erneut." }, { status: 503 });
      }
    } catch {
      return NextResponse.json({ error: "Speicher vorübergehend nicht erreichbar. Bitte versuche es gleich erneut." }, { status: 503 });
    }
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const mailFrom = process.env.MAIL_FROM?.trim() || "Nick Haasmann <portal@nickhaasmann.com>";
  const absoluteDownloadUrl = resolveAbsoluteDownloadUrl(req);
  const html = buildDownloadEmailHtml(firstName, absoluteDownloadUrl);

  if (sendEnabled) {
    if (!resendKey) {
      return NextResponse.json({ error: "E-Mail-Versand ist nicht konfiguriert." }, { status: 503 });
    }
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: mailFrom,
        to: [email],
        subject: "Dein Download: NH Lichtschutz für Mac",
        html,
      }),
    });
    if (!res.ok) {
      return NextResponse.json({ error: "Versand fehlgeschlagen. Bitte versuche es gleich noch einmal." }, { status: 502 });
    }
    return NextResponse.json({ ok: true, mode: "sent" });
  }

  // Preview/dry-run mode: never leak downloadUrl to bypass the email gate.
  return NextResponse.json({ ok: true, mode: "dry-run" });
}
