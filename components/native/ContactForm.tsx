"use client";

import { useState } from "react";
import type { FormEvent } from "react";

type Labels = {
  contactName: string;
  contactEmail: string;
  contactMessage: string;
  contactSubmit: string;
  contactSending: string;
  contactSent: string;
  contactFailed: string;
  contactRequired: string;
};

/** The message form: one field for the reply address, one for the message, one status line that says what happened. */
export default function ContactForm({ t }: { t: Labels }) {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const message = String(data.get("message") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    if (!message || !email) {
      setStatus(t.contactRequired);
      return;
    }
    setBusy(true);
    setStatus(t.contactSending);
    try {
      const response = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: data.get("name") ?? "", email, message }),
      });
      const payload = (await response.json().catch(() => ({}))) as { ok?: boolean };
      if (response.ok && payload.ok) {
        setStatus(t.contactSent);
        form.reset();
      } else {
        setStatus(t.contactFailed);
      }
    } catch {
      setStatus(t.contactFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="contact-card" data-shipsite-contact onSubmit={submit}>
      <div className="field">
        <label htmlFor="contact-name">{t.contactName}</label>
        <input id="contact-name" name="name" type="text" autoComplete="name" />
      </div>
      <div className="field">
        <label htmlFor="contact-email">{t.contactEmail}</label>
        <input id="contact-email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="contact-message">{t.contactMessage}</label>
        <textarea id="contact-message" name="message" required />
      </div>
      <button className="contact-submit" type="submit" aria-busy={busy ? "true" : undefined}>
        {busy ? t.contactSending : t.contactSubmit}
      </button>
      <p className="form-status" data-shipsite-status role="status" aria-live="polite">{status}</p>
    </form>
  );
}
