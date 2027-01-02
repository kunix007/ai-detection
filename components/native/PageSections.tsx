import type { ReactNode } from "react";
import type { PageContent, PageSection } from "../../lib/content";
import { RichText } from "./RichText";

/** A photograph the plan places inside one section, with its truthful caption. */
export type SectionFigure = { src: string; alt: string; caption: string };

/** A section's own content: body prose, steps, items and the comparison table. */
export function SectionContent({ section, figure, media }: { section: PageSection; figure?: SectionFigure; media?: ReactNode }) {
  const flowFigure = section.flow?.length ? (
    <figure className="section-flow">
      <ol>
        {section.flow.map((label) => (
          <li key={label}>{label}</li>
        ))}
      </ol>
      <figcaption>{section.flowNote ?? "The whole loop runs in your browser: nothing uploads."}</figcaption>
    </figure>
  ) : null;
  const body = section.body ? <RichText text={section.body} /> : null;
  const stepList = section.steps?.length ? (
    <ol className="step-list">
      {section.steps.map((step) => (
        <li key={step.title}>
          <h3><RichText as="span" text={step.title} /></h3>
          <RichText text={step.body} />
        </li>
      ))}
    </ol>
  ) : null;
  return (
    <div className="section-body">
      {body}
      {flowFigure}
      {stepList}
      {section.items?.length ? (
        <ul className="fact-list">
          {section.items.map((item) => (
            <li key={item.title} id={item.anchor}>
              <h3>{item.title}</h3>
              <RichText text={item.body} />
            </li>
          ))}
        </ul>
      ) : null}
      {section.table ? (
        <>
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
                {section.table.rows.map((row) => (
                  <tr key={row.cells.join("|")}>
                    {row.cells.map((cell) => (
                      <td key={cell}>
                        <RichText as="span" text={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {(() => {
            const sourceRows = section.table.rows.filter((row) => row.sourceUrl);
            if (!sourceRows.length) return null;
            return (
              <p className="table-sources">
                Sources:{" "}
                {sourceRows.map((row, index) => (
                  <span key={row.sourceUrl}>
                    {index > 0 ? ", " : ""}
                    <a href={row.sourceUrl} target="_blank" rel="noreferrer noopener">
                      {row.cells[0].replace(/^\s*\[([^\]]+)\]\([^)]*\)\s*$/, "$1")}
                    </a>
                  </span>
                ))}
              </p>
            );
          })()}
        </>
      ) : null}
      {figure ? (
        <figure className="section-figure">
          <img src={figure.src} alt={figure.alt} loading="lazy" />
          <figcaption>{figure.caption}</figcaption>
        </figure>
      ) : null}
      {media}
    </div>
  );
}

/** One frozen section, anchored as #<section id>. */
export function CopySection({ section, figure, media }: { section: PageSection; figure?: SectionFigure; media?: ReactNode }) {
  return (
    <section className="copy-section" id={section.id}>
      <h2>{section.title}</h2>
      <SectionContent section={section} figure={figure} media={media} />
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
  figures,
  media,
}: {
  content: PageContent;
  toolHref?: string;
  toolLabel?: string;
  figures?: Record<string, SectionFigure>;
  media?: Record<string, ReactNode>;
}) {
  return (
    <section className="copy-band" aria-label={content.h1}>
      <div className="page-inner">
        <div className="copy-stack">
          {content.sections.map((section) => (
            <CopySection key={section.id} section={section} figure={figures?.[section.id]} media={media?.[section.id]} />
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
