"use client";

import { useState } from "react";
import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import { PageSections } from "./PageSections";
import { RichText } from "./RichText";
import { uiStringsFor } from "../../lib/ui-strings";

export function ContactPage({ content, config }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setStatus(t.contactSending);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("email") ?? ""),
          message: String(data.get("message") ?? ""),
          name: String(data.get("name") ?? ""),
        }),
      });
      const body = (await response.json()) as { ok?: boolean };
      setStatus(body.ok ? t.contactSent : t.contactFailed);
      if (body.ok) form.reset();
    } catch {
      setStatus(t.contactFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SiteHeader config={config} />
      <main className="page-main contact-page">
        <header className="page-intro">
          <h1>{content.h1}</h1>
          {content.heroText ? <RichText className="lede" text={content.heroText} /> : null}
        </header>
        <form className="contact-form" data-shipsite-contact onSubmit={(event) => void onSubmit(event)}>
          <label htmlFor="contact-email">{t.contactEmail}</label>
          <input id="contact-email" type="email" name="email" required autoComplete="email" />
          <label htmlFor="contact-message">{t.contactMessage}</label>
          <textarea id="contact-message" name="message" required minLength={2} rows={6} />
          <button type="submit" className="primary" aria-busy={busy} disabled={busy}>
            {busy ? t.contactSending : t.contactSend}
          </button>
          <p data-shipsite-status role="status" aria-live="polite">{status}</p>
        </form>
        <PageSections content={content} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
