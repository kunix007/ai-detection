import type { ReactNode } from "react";

/** Turns the copy's inline links and emphasis into the page's own elements, leaving the words as written. */
export function RichText({ text }: { text?: string }): ReactNode {
  if (!text) return null;
  const parts: ReactNode[] = [];
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    if (match[1] && match[2]) {
      const href = match[2];
      const external = /^https?:/i.test(href);
      parts.push(
        <a key={`l${key++}`} href={href} {...(external ? { rel: "noopener" } : {})}>
          {match[1]}
        </a>,
      );
    } else {
      parts.push(<strong key={`b${key++}`}>{match[3]}</strong>);
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}
