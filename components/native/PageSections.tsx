import type { ReactNode } from "react";
import { Section, Points } from "../Layout";
import PlanCards from "./PlanCards";
import { RichText } from "./RichText";

export { RichText };

export type DocSection = {
  id?: string;
  title?: string;
  body?: string;
  items?: Array<{ title?: string; text?: string; body?: string }>;
  steps?: Array<{ title?: string; text?: string; body?: string }>;
  table?: unknown;
  image?: unknown;
};

export type DocFaq = { question?: string; answer?: string };

function SectionItems({ items, ordered }: { items: NonNullable<DocSection["items"]>; ordered?: boolean }) {
  return (
    <Points
      ordered={ordered}
      items={items.map((item, index) => ({
        key: String(index),
        title: item.title ? <RichText text={item.title} /> : undefined,
        text: <RichText text={item.text ?? item.body} />,
      }))}
    />
  );
}

type Cell = string | number;

/** The copy's table, whether it is written as rows of cells or as a caption, columns and rows. */
function readTable(table: unknown): { caption?: string; head: Cell[] | null; body: Cell[][]; notes?: string[] } | null {
  if (!table) return null;
  if (Array.isArray(table) && table.length) {
    const [head, ...rest] = table as Cell[][];
    return { head: Array.isArray(head) ? head : null, body: rest.filter(Array.isArray) };
  }
  if (typeof table === "object") {
    const doc = table as {
      caption?: string;
      columns?: Cell[];
      rows?: Array<Cell[] | { cells?: Cell[] }>;
      notes?: string[];
    };
    const body = (doc.rows ?? []).map((row) => (Array.isArray(row) ? row : (row?.cells ?? [])));
    const head = Array.isArray(doc.columns) && doc.columns.length ? doc.columns : null;
    if (!head && !body.length) return null;
    return { caption: doc.caption, head, body, notes: doc.notes };
  }
  return null;
}

function Table({ table }: { table: unknown }) {
  const doc = readTable(table);
  if (!doc) return null;
  return (
    <div className="table-wrap">
      <table className="compare">
        {doc.caption ? <caption>{doc.caption}</caption> : null}
        {doc.head ? (
          <thead>
            <tr>{doc.head.map((cell, index) => <th key={index} scope="col"><RichText text={String(cell)} /></th>)}</tr>
          </thead>
        ) : null}
        <tbody>
          {doc.body.map((row, index) => (
            <tr key={index}>
              {row.map((cell, cellIndex) => (cellIndex === 0
                ? <th key={cellIndex} scope="row"><RichText text={String(cell)} /></th>
                : <td key={cellIndex} data-label={doc.head?.[cellIndex] ? String(doc.head[cellIndex]) : undefined}><RichText text={String(cell)} /></td>))}
            </tr>
          ))}
        </tbody>
      </table>
      {doc.notes?.length ? (
        <ul className="table-notes">
          {doc.notes.map((note, index) => <li key={index}><RichText text={note} /></li>)}
        </ul>
      ) : null}
    </div>
  );
}

/** One section of the copy, rendered in the array's own order. */
export function CopySection({ section, className }: { section: DocSection; className?: string }) {
  const items = section.items ?? section.steps ?? [];
  const isPlans = section.id === "plans";
  return (
    <Section
      id={section.id}
      title={section.title}
      lead={section.body ? <RichText text={section.body} /> : undefined}
      className={className}
    >
      {Array.isArray(section.table) && section.table.length ? <Table table={section.table} /> : null}
      {!Array.isArray(section.table) && isPlans && items.length ? <PlanCards items={items} /> : null}
      {!Array.isArray(section.table) && !isPlans && Array.isArray(section.table) ? <Table table={section.table} /> : null}
      {items.length && !isPlans ? (
        <SectionItems items={items} ordered={Boolean(section.steps)} />
      ) : null}
    </Section>
  );
}

/** The whole copy below the page's own opening: every section in the order the owner keeps in the Studio. */
export function CopySections({ sections, className }: { sections?: DocSection[]; className?: string }) {
  if (!sections?.length) return null;
  return <>{sections.map((section, index) => <CopySection key={section.id ?? index} section={section} className={className} />)}</>;
}

/** The questions the page answers, in one list. */
export function FaqList({ faq }: { faq?: DocFaq[] }) {
  if (!faq?.length) return null;
  return (
    <dl className="faq-list">
      {faq.map((entry, index) => (
        <div className="faq-item" key={index}>
          <dt className="faq-q">{entry.question}</dt>
          <dd className="faq-a"><RichText text={entry.answer} /></dd>
        </div>
      ))}
    </dl>
  );
}
