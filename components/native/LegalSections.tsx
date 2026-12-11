import type { ReactNode } from "react";
import type { PageSection } from "@/lib/content";
import { InlineText } from "./blocks";

export function LegalSections({ sections }: { sections: PageSection[] }): ReactNode {
  return <div className="legal-sections">{sections.map((section) => <section id={section.id} key={section.id}>
    <h2>{section.title}</h2>
    {section.body ? <p><InlineText text={section.body} /></p> : null}
    {section.items?.map((item, index) => <div className="legal-subsection" key={`${item.title}-${index}`}>
      {item.title ? <h3>{item.title}</h3> : null}
      {item.body ? <p><InlineText text={item.body} /></p> : null}
    </div>)}
    {section.table ? <div className="legal-table-note"><InlineText text={section.table.caption ?? ""} /></div> : null}
  </section>)}</div>;
}
