"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import type { NativeRouteProps } from "./registry";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { InlineText } from "./blocks";
import { uiStringsFor } from "@/lib/ui-strings";

export default function ContactPage({ route, content, config }: NativeRouteProps) {
  const s = uiStringsFor(config.language);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true); setStatus(s.sending);
    try {
      const data = new FormData(form);
      const response = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: data.get("name"), email: data.get("email"), message: data.get("message") }) });
      const result = await response.json() as { ok?: boolean };
      if (!response.ok || !result.ok) throw new Error("failed");
      setStatus(s.sent); form.reset();
    } catch { setStatus(s.sendFailed); }
    finally { setBusy(false); }
  }
  return <><a className="skip-link" href="#main">{s.skipToContent}</a><SiteHeader config={config} route={route} language={config.language} />
    <main id="main"><div className="ss-band contact-page"><div className="container">
      <header className="inner-head"><h1>{content.h1}</h1><p><InlineText text={content.heroText} /></p></header>
      <div className="contact-grid">{content.sections.map((section) => <section id={section.id} className={`contact-section contact-${section.id}`} key={section.id}>
        <h2>{section.title}</h2>
        {section.id === "form" ? <>
          <p><InlineText text={section.body ?? ""} /></p>
          <form data-shipsite-contact className="contact-form" onSubmit={submit} aria-label={s.contactFormLabel}>
            <label>{s.contactName}<input name="name" type="text" autoComplete="name" /></label>
            <label>{s.contactEmail}<input name="email" type="email" autoComplete="email" required /></label>
            <label>{s.contactMessage}<textarea name="message" rows={7} required /></label>
            <button className="ss-primary" type="submit" aria-busy={busy} disabled={busy}>{busy ? s.sending : s.sendMessage}</button>
            <p data-shipsite-status role="status" aria-live="polite">{status}</p>
          </form>
        </> : null}
        {section.id === "email" ? <div className="contact-direct"><p><InlineText text={section.body ?? ""} /></p><a className="contact-address" href={`mailto:${s.contactEmailAddress}`}>{s.contactEmailAddress}</a></div> : null}
        {section.id === "replies" ? <>{section.items?.map((item) => <p key={item.title}><strong>{item.title}</strong>{item.body ? <><br /><InlineText text={item.body} /></> : null}</p>)}</> : null}
        {section.id === "faq" ? <div className="contact-faq">{content.faq?.map((item) => <details key={item.question}><summary>{item.question}</summary><p><InlineText text={item.answer} /></p></details>)}</div> : null}
      </section>)}</div>
      <a className="text-link contact-tool-link" href="/free-ai-detector/">{content.ctas?.[0]?.label ?? s.reportCta}</a>
    </div></div></main><SiteFooter config={config} language={config.language} /></>;
}
