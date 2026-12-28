"use server";

import crypto from "node:crypto";
import { headers } from "next/headers";
import { getAdminDb, isSupabaseConfigured } from "@/lib/supabase";

const POW_DIFFICULTY = 3;
const MIN_SUBMIT_DELAY_MS = 3000;
const MAX_CHALLENGE_AGE_MS = 2 * 60 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 2;
const RATE_LIMIT_WINDOW_DAYS = 7;
const consumedChallengeSalts = new Map<string, number>();

const BLOCKED_EMAIL_DOMAINS = new Set<string>([
  "probox.my.id",
  "yopmail.com",
  "mailinator.com",
  "tempmail.com",
  "guerrillamail.com",
  "10minutemail.com",
  "trashmail.com",
]);

export interface ContactChallenge {
  salt: string;
  ts: number;
  difficulty: number;
  sig: string;
}

function getSigningSecret(): string {
  return (
    process.env.CONTACT_FORM_SECRET ||
    process.env.BREVO_API_KEY ||
    process.env.RESEND_API_KEY ||
    "cg-audiovisuel-contact-secret"
  );
}

function signChallenge(salt: string, ts: number, difficulty: number): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(`${salt}:${ts}:${difficulty}`)
    .digest("hex");
}

function verifyChallengeSignature(
  salt: string,
  ts: number,
  difficulty: number,
  sig: string
): boolean {
  const expected = signChallenge(salt, ts, difficulty);
  if (expected.length !== sig.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(expected, "utf8"),
    Buffer.from(sig, "utf8")
  );
}

function registerConsumedSalt(salt: string): boolean {
  const now = Date.now();
  for (const [k, ts] of consumedChallengeSalts.entries()) {
    if (now - ts > MAX_CHALLENGE_AGE_MS) {
      consumedChallengeSalts.delete(k);
    }
  }
  if (consumedChallengeSalts.has(salt)) return false;
  consumedChallengeSalts.set(salt, now);
  return true;
}

async function getClientIp(): Promise<string> {
  try {
    const h = await headers();
    const cfIp = h.get("cf-connecting-ip")?.trim();
    if (cfIp) return cfIp;
    const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (forwarded) return forwarded;
    const realIp = h.get("x-real-ip")?.trim();
    if (realIp) return realIp;
  } catch {
    // Fallback si headers indisponibles
  }
  return "unknown";
}

function generateTicketId(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "CG-";
  for (let i = 0; i < 5; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildContactEmailHtml(params: {
  ticketId: string;
  serviceLabel: string;
  preferredDate: string;
  preferredSlot: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  location: string;
  message: string;
  replyEmail: string;
}): string {
  const {
    ticketId,
    serviceLabel,
    preferredDate,
    preferredSlot,
    clientName,
    clientEmail,
    clientPhone,
    location,
    message,
    replyEmail,
  } = params;

  const dateLine =
    preferredDate && preferredDate !== "Non précisée"
      ? `${escapeHtml(preferredDate)}${preferredSlot && preferredSlot !== "Non précisé" ? ` · ${escapeHtml(preferredSlot)}` : ""}`
      : "Non précisée";

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Demande de contact — ${escapeHtml(ticketId)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F5F3EE;font-family:'Montserrat','Helvetica Neue',Arial,sans-serif;color:#1A1917;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F5F3EE;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #D8CFC8;">
          <!-- En-tête Royale Blue -->
          <tr>
            <td style="background-color:#0F234D;padding:28px 32px;border-bottom:3px solid #D6BE8A;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <img src="${escapeHtml((process.env.NEXT_PUBLIC_SITE_URL || "https://cg-audiovisuel.cgaudiovisuel.workers.dev").replace(/\/+$/, ""))}/images/cg-logo.png" alt="CG Audiovisuel" height="44" style="display:block;height:44px;width:auto;vertical-align:middle;" />
                    <span style="display:inline-block;color:#FFFFFF;font-size:13px;font-weight:600;letter-spacing:0.24em;text-transform:uppercase;margin-left:12px;vertical-align:middle;">Audiovisuel</span>
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="display:inline-block;border:1px solid #D6BE8A;color:#D6BE8A;font-size:11px;font-weight:600;letter-spacing:0.14em;padding:4px 10px;text-transform:uppercase;">${escapeHtml(ticketId)}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Corps -->
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 8px 0;font-size:11px;font-weight:600;letter-spacing:0.2em;color:#3B5284;text-transform:uppercase;">
                Confirmation de demande
              </p>
              <h1 style="margin:0 0 14px 0;font-size:22px;font-weight:600;line-height:1.25;color:#000000;">
                Merci ${escapeHtml(clientName)}, votre demande a bien été transmise.
              </h1>
              <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#59544E;">
                Nous revenons vers vous sous 24 heures ouvrées. Voici le récapitulatif des informations envoyées :
              </p>

              <!-- Tableau récapitulatif -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #D8CFC8;background-color:#F5F3EE;margin-bottom:24px;">
                <tr>
                  <td style="padding:11px 16px;border-bottom:1px solid #D8CFC8;font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#0F234D;width:36%;">Objet</td>
                  <td style="padding:11px 16px;border-bottom:1px solid #D8CFC8;font-size:13px;font-weight:600;color:#1A1917;">${escapeHtml(serviceLabel)}</td>
                </tr>
                <tr>
                  <td style="padding:11px 16px;border-bottom:1px solid #D8CFC8;font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#0F234D;">Date(s)</td>
                  <td style="padding:11px 16px;border-bottom:1px solid #D8CFC8;font-size:13px;color:#1A1917;">${dateLine}</td>
                </tr>
                <tr>
                  <td style="padding:11px 16px;border-bottom:1px solid #D8CFC8;font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#0F234D;">Nom</td>
                  <td style="padding:11px 16px;border-bottom:1px solid #D8CFC8;font-size:13px;color:#1A1917;">${escapeHtml(clientName)}</td>
                </tr>
                <tr>
                  <td style="padding:11px 16px;border-bottom:1px solid #D8CFC8;font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#0F234D;">E-mail</td>
                  <td style="padding:11px 16px;border-bottom:1px solid #D8CFC8;font-size:13px;color:#1A1917;">
                    <a href="mailto:${escapeHtml(clientEmail)}" style="color:#0F234D;text-decoration:none;">${escapeHtml(clientEmail)}</a>
                  </td>
                </tr>
                ${
                  clientPhone
                    ? `<tr>
                  <td style="padding:11px 16px;border-bottom:1px solid #D8CFC8;font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#0F234D;">Téléphone</td>
                  <td style="padding:11px 16px;border-bottom:1px solid #D8CFC8;font-size:13px;color:#1A1917;">${escapeHtml(clientPhone)}</td>
                </tr>`
                    : ""
                }
                <tr>
                  <td style="padding:11px 16px;font-size:11px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#0F234D;">Lieu</td>
                  <td style="padding:11px 16px;font-size:13px;color:#1A1917;">${escapeHtml(location || "Non précisé")}</td>
                </tr>
              </table>

              <!-- Message -->
              <p style="margin:0 0 8px 0;font-size:11px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:#0F234D;">
                Détails du projet
              </p>
              <div style="border-left:3px solid #0F234D;background-color:#FFFFFF;border-top:1px solid #D8CFC8;border-right:1px solid #D8CFC8;border-bottom:1px solid #D8CFC8;padding:16px 18px;font-size:13px;line-height:1.65;color:#1A1917;white-space:pre-line;">
                ${escapeHtml(message || "Aucun détail complémentaire renseigné.")}
              </div>

              <p style="margin:24px 0 0 0;font-size:12px;line-height:1.6;color:#59544E;">
                Pour compléter votre demande, vous pouvez répondre directement à cet e-mail (<a href="mailto:${escapeHtml(replyEmail)}" style="color:#0F234D;font-weight:600;text-decoration:none;">${escapeHtml(replyEmail)}</a>).
              </p>
            </td>
          </tr>

          <!-- Pied de page -->
          <tr>
            <td style="background-color:#F5F3EE;border-top:1px solid #D8CFC8;padding:18px 32px;font-size:11px;color:#59544E;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="letter-spacing:0.12em;text-transform:uppercase;">CG Audiovisuel — Photographie &amp; Vidéo</td>
                  <td align="right" style="color:#0F234D;font-weight:600;">Réf. ${escapeHtml(ticketId)}</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function getContactChallenge(): Promise<ContactChallenge> {
  const salt = crypto.randomBytes(16).toString("hex");
  const ts = Date.now();
  const difficulty = POW_DIFFICULTY;
  const sig = signChallenge(salt, ts, difficulty);
  return { salt, ts, difficulty, sig };
}

export async function sendContactRequest(formData: FormData): Promise<{
  success: boolean;
  ticketId?: string;
  error?: string;
}> {
  // 1. Honeypot anti-bot
  const honeypot = String(formData.get("company_tax_id") ?? "").trim();
  if (honeypot) {
    return { success: true, ticketId: "CG-OK" };
  }

  // 2. Preuve de travail (PoW HMAC)
  const powSalt = String(formData.get("pow_salt") ?? "").trim();
  const powTs = Number(formData.get("pow_ts") ?? 0);
  const powDifficulty = Number(formData.get("pow_difficulty") ?? 0);
  const powSig = String(formData.get("pow_sig") ?? "").trim();
  const powNonce = String(formData.get("pow_nonce") ?? "").trim();

  if (
    !powSalt ||
    !powSig ||
    !powNonce ||
    !Number.isFinite(powTs) ||
    powDifficulty !== POW_DIFFICULTY ||
    !verifyChallengeSignature(powSalt, powTs, powDifficulty, powSig)
  ) {
    return {
      success: false,
      error: "Vérification de sécurité invalide. Rechargez la page.",
    };
  }

  const elapsed = Date.now() - powTs;
  if (elapsed < MIN_SUBMIT_DELAY_MS || elapsed > MAX_CHALLENGE_AGE_MS) {
    return {
      success: false,
      error: "Veuillez patienter un instant avant de renvoyer le formulaire.",
    };
  }

  const hash = crypto
    .createHash("sha256")
    .update(`${powSalt}:${powNonce}`)
    .digest("hex");

  if (!hash.startsWith("0".repeat(POW_DIFFICULTY))) {
    return { success: false, error: "Validation anti-spam incomplète." };
  }

  if (!registerConsumedSalt(powSalt)) {
    return { success: false, error: "Ce formulaire a déjà été soumis." };
  }

  // 3. Validation des champs
  const serviceLabel = String(formData.get("service_label") ?? "").trim();
  const preferredDate = String(formData.get("preferred_date") ?? "").trim();
  const preferredSlot = String(formData.get("preferred_slot") ?? "").trim();
  const clientName = String(formData.get("client_name") ?? "").trim();
  const clientEmail = String(formData.get("client_email") ?? "")
    .trim()
    .toLowerCase();
  const clientPhone = String(formData.get("client_phone") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!clientName || !clientEmail || !serviceLabel) {
    return {
      success: false,
      error: "Merci de renseigner votre nom, e-mail et objet.",
    };
  }

  const emailDomain = clientEmail.split("@")[1] ?? "";
  if (!emailDomain || BLOCKED_EMAIL_DOMAINS.has(emailDomain)) {
    return {
      success: false,
      error: "Veuillez utiliser une adresse e-mail valide.",
    };
  }

  // 4. Cloudflare Turnstile (actif dès que TURNSTILE_SECRET_KEY est défini)
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (turnstileSecret) {
    const turnstileToken = String(
      formData.get("cf_turnstile_response") ?? ""
    ).trim();
    if (!turnstileToken) {
      return {
        success: false,
        error: "Merci de valider la vérification anti-robot.",
      };
    }
    try {
      const verifyRes = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            secret: turnstileSecret,
            response: turnstileToken,
          }),
        }
      );
      const verifyJson = (await verifyRes.json()) as { success?: boolean };
      if (!verifyJson.success) {
        return {
          success: false,
          error: "Vérification Turnstile échouée. Réessayez.",
        };
      }
    } catch {
      return { success: false, error: "Impossible de vérifier Turnstile." };
    }
  }

  // 5. Rate-limit BDD : max 2 envois / 7 jours / IP (purge automatique > 7 jours)
  const clientIp = await getClientIp();
  if (isSupabaseConfigured()) {
    const db = getAdminDb();
    if (db) {
      const cutoffIso = new Date(
        Date.now() - RATE_LIMIT_WINDOW_DAYS * 24 * 60 * 60 * 1000
      ).toISOString();

      await db.from("form_rate_limits").delete().lt("created_at", cutoffIso);

      const { count } = await db
        .from("form_rate_limits")
        .select("id", { count: "exact", head: true })
        .eq("ip_address", clientIp)
        .gte("created_at", cutoffIso);

      if ((count ?? 0) >= RATE_LIMIT_MAX_REQUESTS) {
        return {
          success: false,
          error:
            "Vous avez atteint la limite de 2 demandes sur 7 jours. Contactez-nous directement par téléphone ou e-mail.",
        };
      }
    }
  }

  const ticketId = generateTicketId();

  // 6. Envoi unique via Brevo : client en `to`, CG Audiovisuel en `bcc` (CCI)
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  const recipient =
    process.env.CONTACT_RECIPIENT_EMAIL?.trim() || "contact@cgaudiovisuel.fr";
  const senderEmail = process.env.CONTACT_FROM_EMAIL?.trim() || recipient;
  const senderName = process.env.CONTACT_FROM_NAME?.trim() || "CG Audiovisuel";

  const emailHtml = buildContactEmailHtml({
    ticketId,
    serviceLabel,
    preferredDate,
    preferredSlot,
    clientName,
    clientEmail,
    clientPhone,
    location,
    message,
    replyEmail: recipient,
  });

  if (brevoKey) {
    try {
      const payload: Record<string, unknown> = {
        sender: { name: senderName, email: senderEmail },
        to: [{ email: clientEmail, name: clientName }],
        replyTo: { email: clientEmail, name: clientName },
        subject: `[${ticketId}] ${serviceLabel} — ${clientName}`,
        htmlContent: emailHtml,
      };

      // Ajout de CG Audiovisuel en CCI (bcc) si différent du destinataire
      if (recipient.toLowerCase() !== clientEmail.toLowerCase()) {
        payload.bcc = [{ email: recipient, name: senderName }];
      }

      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": brevoKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errBody = await res.text();
        console.error("Erreur Brevo :", res.status, errBody);
        return {
          success: false,
          error: "L'envoi de l'e-mail a échoué. Réessayez plus tard.",
        };
      }
    } catch (err) {
      console.error("Erreur Brevo :", err);
      return {
        success: false,
        error: "Impossible de joindre le service d'e-mail.",
      };
    }
  }

  // Enregistrement du hit rate-limit après envoi réussi
  if (isSupabaseConfigured()) {
    const db = getAdminDb();
    if (db) {
      await db.from("form_rate_limits").insert([{ ip_address: clientIp }]);
    }
  }

  return { success: true, ticketId };
}
