import type { Metadata } from "next";
import { SITE } from "@/lib/constants";
import { ContactForm } from "./form";

export const metadata: Metadata = { title: "Contact us" };

export default function ContactPage() {
  return (
    <div className="page max-w-2xl pt-14">
      <h1 className="text-5xl tracking-tight">Contact us</h1>
      <p className="mb-9 mt-3 text-lg text-muted">
        Someone will get back to you within 24 hours. You can also email{" "}
        <a href={`mailto:${SITE.contactEmail}`} className="text-ink underline underline-offset-4">
          {SITE.contactEmail}
        </a>
        .
      </p>
      <ContactForm />
    </div>
  );
}
