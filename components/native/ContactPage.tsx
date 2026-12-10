"use client";

import { useState } from "react";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Container, Section, Points } from "@/components/Layout";
import type { NativeRouteProps } from "@/components/native/registry";
import { uiStringsFor } from "@/lib/ui-strings";
import { renderCopy } from "./copy";

export function ContactPage({ content, config, route }: NativeRouteProps) {
  const t = uiStringsFor(config.language);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const sections = content.sections ?? [];

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setStatus(t.contactSending);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: String(data.get("email") ?? ""), message: String(data.get("message") ?? "") }),
      });
      setStatus(res.ok ? t.contactSent : t.contactFail);
      if (res.ok) form.reset();
    } catch {
      setStatus(t.contactFail);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SiteHeader config={config} currentPath={route.path} />
      <main id="main" className="page-main">
        <Container>
          <header className="page-head">
            <h1 className="text-display">{content.h1}</h1>
            {content.heroText ? <p className="lede">{renderCopy(content.heroText)}</p> : null}
          </header>
        <Section id={sections[0]?.id ?? "write"} title={sections[0]?.title ?? "Write"}>
          {sections[0]?.body ? <p>{renderCopy(sections[0].body)}</p> : null}
          <form className="contact-form" data-shipsite-contact onSubmit={onSubmit}>
            <label htmlFor="contact-email">{t.contactEmail}</label>
            <input id="contact-email" type="email" name="email" required autoComplete="email" />
            <label htmlFor="contact-message">{t.contactMessage}</label>
            <textarea id="contact-message" name="message" required rows={6} />
            <button type="submit" aria-busy={busy || undefined}>{t.contactSend}</button>
            <p data-shipsite-status role="status" aria-live="polite">{status}</p>
          </form>
        </Section>
        {sections.slice(1).map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            {section.body ? <p>{renderCopy(section.body)}</p> : null}
            {section.items?.length ? (
              <Points items={section.items.map((item) => ({ title: item.title, body: renderCopy(item.body ?? "") }))} />
            ) : null}
          </Section>
        ))}
        </Container>
        <div className="page-closing">
          <p>
            Ready to check a draft? The <a href="/">free AI checker</a> on the home page scores your text
            sentence by sentence, with no sign up.
          </p>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
