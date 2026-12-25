import "server-only";
import { Resend } from "resend";
import { SITE } from "./constants";

type Email = { to: string; subject: string; heading: string; lines: string[]; cta?: { label: string; url: string }; replyTo?: string };

function html({ heading, lines, cta }: Email) {
  const p = (s: string) =>
    `<p style="margin:0 0 14px;font:16px/1.55 Georgia,serif;color:#1c1a17">${s.replace(/</g, "&lt;")}</p>`;
  const button = cta
    ? `<p style="margin:24px 0"><a href="${cta.url}" style="background:#1c1a17;color:#f6f1e7;padding:12px 22px;text-decoration:none;font:13px Georgia,serif;letter-spacing:.12em;text-transform:uppercase">${cta.label}</a></p>`
    : "";
  return `<div style="background:#f6f1e7;padding:40px 24px"><div style="max-width:560px;margin:0 auto">
    <p style="font:12px Georgia,serif;letter-spacing:.14em;text-transform:uppercase;color:#6b655b;margin:0 0 6px">${SITE.place} — Est. ${SITE.established}</p>
    <h1 style="font:400 34px Georgia,serif;margin:0 0 24px;color:#1c1a17;border-bottom:3px double #1c1a17;padding-bottom:12px">${SITE.name}</h1>
    <h2 style="font:400 22px Georgia,serif;margin:0 0 16px;color:#1c1a17">${heading}</h2>
    ${lines.map(p).join("")}${button}
    <p style="font:italic 13px Georgia,serif;color:#6b655b;margin-top:32px">${SITE.motto}.</p>
  </div></div>`;
}

/**
 * Sends through Resend when RESEND_API_KEY is set; otherwise logs to the server console.
 * Resolves to whether Resend accepted the email.
 */
export async function sendEmail(email: Email): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.info(`[email:dev] to=${email.to} subject="${email.subject}"\n  ${email.lines.join("\n  ")}${email.cta ? `\n  -> ${email.cta.url}` : ""}`);
    return false;
  }
  try {
    const { error } = await new Resend(key).emails.send({
      from: process.env.EMAIL_FROM ?? `${SITE.name} <onboarding@resend.dev>`,
      to: email.to,
      subject: email.subject,
      html: html(email),
      replyTo: email.replyTo,
    });
    if (error) console.error("[email] send failed", error);
    return !error;
  } catch (err) {
    // Email is best-effort; never block a booking on it.
    console.error("[email] send failed", err);
    return false;
  }
}

export function siteUrl(path = "") {
  return `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}${path}`;
}
