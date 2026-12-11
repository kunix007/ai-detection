// Shared content blocks for the site's pages: the approved copy renders
// through these — inline links, figures with their credit, data tables with
// their sources, steps, items and the closing action back to the tool. Page
// compositions differ (each page arranges its own sections); these are the
// system's blocks, not a page layout.

import Link from "next/link";
import type { ReactNode } from "react";
import { renderInline } from "@/lib/inline";

export type Item = { title: string; body: string };
export type Step = { title: string; body: string };
export type ImageRef = {
  src: string;
  alt: string;
  credit: string;
  sourceUrl: string;
};
export type TableRow = {
  cells: string[];
  status?: string;
  recordKey?: string;
  evidenceRefs?: string[];
  observedAt?: string;
  sourceUrl?: string;
};
export type TableData = {
  caption?: string;
  columns: string[];
  rows: TableRow[];
  lastCheckedAt?: string;
};
export type PageSection = {
  id: string;
  title: string;
  body: string;
  items?: Item[];
  steps?: Step[];
  table?: TableData;
  image?: ImageRef;
};

export function InlineText({ text }: { text: string }): ReactNode {
  return <>{renderInline(text)}</>;
}

export function FigureBlock({ image }: { image: ImageRef }): ReactNode {
  let host = image.sourceUrl;
  try {
    host = new URL(image.sourceUrl).host;
  } catch {
    // keep the raw text if the URL does not parse
  }
  return (
    <figure className="ss-figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.src} alt={image.alt} loading="lazy" />
      <figcaption>
        {image.credit} —{" "}
        <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">
          {host}
        </a>
      </figcaption>
    </figure>
  );
}

const isExternalSource = (url?: string) =>
  typeof url === "string" && url.startsWith("https://") && !url.includes("site.example");

export function DataTable({ table }: { table: TableData }): ReactNode {
  const sourceColumn = table.columns.findIndex((column) => /source/i.test(column));
  return (
    <div
      className="ss-table-scroll"
      role="region"
      aria-label={table.caption ?? "Data table"}
      tabIndex={0}
    >
      <table className="ss-table">
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>
            {table.columns.map((column) => (
              <th key={column} scope="col">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.cells.map((cell, cellIndex) => {
                const linkable =
                  isExternalSource(row.sourceUrl) &&
                  (sourceColumn >= 0 ? cellIndex === sourceColumn : cellIndex === 0);
                return (
                  <td key={cellIndex}>
                    {linkable ? (
                      <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer">
                        {cell}
                      </a>
                    ) : (
                      cell
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Items({ items }: { items: Item[] }): ReactNode {
  if (items.length === 3) {
    return (
      <ul className="cards">
        {items.map((item) => (
          <li className="card" key={item.title}>
            <h3>{item.title}</h3>
            <p>
              <InlineText text={item.body} />
            </p>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul className="items">
      {items.map((item) => (
        <li key={item.title}>
          <h3>{item.title}</h3>
          <p>
            <InlineText text={item.body} />
          </p>
        </li>
      ))}
    </ul>
  );
}

function Steps({ steps }: { steps: Step[] }): ReactNode {
  return (
    <ol className="steps">
      {steps.map((step) => (
        <li key={step.title}>
          <h3>{step.title}</h3>
          <p>
            <InlineText text={step.body} />
          </p>
        </li>
      ))}
    </ol>
  );
}

function ClosingAction({ action }: { action: { label: string; href: string } }): ReactNode {
  return (
    <Link className="ss-primary closing-cta" href={action.href}>
      {action.label}
    </Link>
  );
}

export function SectionBlock({
  section,
  closingAction,
}: {
  section: PageSection;
  closingAction?: { label: string; href: string };
}): ReactNode {
  const { title, body, steps, items, table, image } = section;
  const lede = body ? (
    <p className="section-lede">
      <InlineText text={body} />
    </p>
  ) : null;
  return (
    <section className="ss-section ss-band ss-lines">
      <div>
        <h2>{title}</h2>
        {image ? (
          <div className="section-split">
            <div className="section-split-text">
              {lede}
              {steps ? <Steps steps={steps} /> : null}
              {items ? <Items items={items} /> : null}
              {closingAction ? <ClosingAction action={closingAction} /> : null}
            </div>
            <FigureBlock image={image} />
          </div>
        ) : (
          <>
            {lede}
            {steps ? <Steps steps={steps} /> : null}
            {items ? <Items items={items} /> : null}
            {table ? <DataTable table={table} /> : null}
            {closingAction ? <ClosingAction action={closingAction} /> : null}
          </>
        )}
      </div>
    </section>
  );
}

export function FaqBlock({
  faq,
  heading,
}: {
  faq: { question: string; answer: string }[];
  heading: string;
}): ReactNode {
  return (
    <section className="ss-section ss-band ss-lines">
      <div>
        <h2>{heading}</h2>
        <div className="faq-list">
          {faq.map((item) => (
            <div className="faq-item" key={item.question}>
              <h3>{item.question}</h3>
              <p>
                <InlineText text={item.answer} />
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
