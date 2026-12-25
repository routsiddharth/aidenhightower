"use server";

import { z } from "zod";
import { CONTACT_ISSUES, SITE } from "@/lib/constants";
import { sendEmail } from "@/lib/email";
import type { FormState } from "./account";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(80),
  email: z.email("Please enter a valid email address.").max(200),
  issue: z.enum(CONTACT_ISSUES, "Please choose what this is about."),
  message: z.string().trim().min(10, "Please write a little more in your message.").max(4000),
});

export async function sendContactMessage(_: FormState, form: FormData): Promise<FormState> {
  // Hidden field that only bots fill in.
  if (form.get("website")) return { ok: "Thanks, your message was sent." };

  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  const { name, email, issue, message } = parsed.data;

  const delivered = await sendEmail({
    to: SITE.contactEmail,
    replyTo: email,
    subject: `Contact form: ${issue}`,
    heading: issue,
    lines: [`From ${name} (${email})`, ...message.split(/\n+/)],
  });

  // Never claim a message went out when no real inbox is set up. Locally it's printed to the console.
  const live = process.env.NODE_ENV === "production";
  if (live && (!delivered || !process.env.CONTACT_EMAIL)) {
    return { error: "We couldn't send your message just now. Please try again later." };
  }
  return { ok: "Thanks, your message was sent." };
}
