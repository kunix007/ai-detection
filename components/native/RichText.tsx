import type { ReactNode } from "react";

/**
 * Approved copy carries inline markdown links ("[guide](https://…)") and the
 * occasional emphasis. Render them as real links and real <em>, never as the
 * brackets themselves.
 */
function parseInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    if (match[1] && match[2]) {
      const external = /^https?:/i.test(match[2]);
      nodes.push(
        <a
          key={`${keyPrefix}-l${index}`}
          className="inline-link"
          href={match[2]}
          {...(external ? { rel: "noreferrer noopener", target: "_blank" } : {})}
        >
          {match[1]}
        </a>,
      );
    } else if (match[3]) {
      nodes.push(<strong key={`${keyPrefix}-b${index}`}>{match[3]}</strong>);
    } else if (match[4]) {
      nodes.push(<em key={`${keyPrefix}-i${index}`}>{match[4]}</em>);
    }
    last = match.index + match[0].length;
    index += 1;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function RichText({ text, as: Tag = "p", className }: { text: string; as?: "p" | "span" | "div"; className?: string }) {
  const paragraphs = text.split(/\n{2,}/).filter((part) => part.trim().length > 0);
  if (paragraphs.length <= 1) {
    return <Tag className={className}>{parseInline(text, "t")}</Tag>;
  }
  return (
    <div className={className ? `${className} prose-split` : "prose-split"}>
      {paragraphs.map((part, index) => (
        <p key={index}>{parseInline(part, `p${index}`)}</p>
      ))}
    </div>
  );
}

export { parseInline };
