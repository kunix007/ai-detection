import type { PageContent, PageSection } from "../../lib/content";
import { RichText } from "./RichText";

/** A section's own content: body prose, steps, items and the comparison table. */
export function SectionContent({ section }: { section: PageSection }) {
  return (
    <div className="section-body">
      {section.body ? <RichText text={section.body} /> : null}
      {section.steps?.length ? (
        <ol className="step-list">
          {section.steps.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <RichText text={step.body} />
            </li>
          ))}
        </ol>
      ) : null}
      {section.items?.length ? (
        <ul className="fact-list">
          {section.items.map((item) => (
            <li key={item.title}>
              <h3>{item.title}</h3>
              <RichText text={item.body} />
            </li>
          ))}
        </ul>
      ) : null}
      {section.table ? (
        <div className="table-scroll">
          <table>
            {section.table.caption ? <caption>{section.table.caption}</caption> : null}
            <thead>
              <tr>
                {section.table.columns.map((column) => (
                  <th key={column} scope="col">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.table.rows.map((row, rowIndex) => (
                <tr key={row.cells.join("|")}>
                  {row.cells.map((cell, cellIndex) => (
                    <td key={`${rowIndex}-${cellIndex}`}>
                      <RichText as="span" text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

/** One frozen section, anchored as #<section id>. */
export function CopySection({ section }: { section: PageSection }) {
  return (
    <section className="copy-section" id={section.id}>
      <h2>{section.title}</h2>
      <SectionContent section={section} />
    </section>
  );
}

export function PageFaq({ content }: { content: PageContent }) {
  if (!content.faq?.length) return null;
  return (
    <section className="copy-section" id="faq">
      <h2>Questions</h2>
      <dl className="faq-list">
        {content.faq.map((item) => (
          <div key={item.question}>
            <dt>{item.question}</dt>
            <dd>
              <RichText text={item.answer} as="span" />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function PageSections({
  content,
  toolHref,
  toolLabel,
}: {
  content: PageContent;
  toolHref?: string;
  toolLabel?: string;
}) {
  return (
    <section className="copy-band" aria-label={content.h1}>
      <div className="page-inner">
        <div className="copy-stack">
          {content.sections.map((section) => (
            <CopySection key={section.id} section={section} />
          ))}
          <PageFaq content={content} />
          {toolHref && toolLabel ? (
            <p className="back-to-tool">
              <a className="closing-action" href={toolHref}>
                {toolLabel}
              </a>
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
