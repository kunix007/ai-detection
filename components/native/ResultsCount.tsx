"use client";

import { useEffect, useState } from "react";

/**
 * The offer's measurement line: how many checks this site itself completed in
 * the last seven days, read from the site's own event log (/api/_site/results).
 * The number is measured on every visit, never written into copy; when it
 * cannot be read nothing is shown rather than a guessed figure.
 */
export function ResultsCount({ one, many, none }: { one: string; many: string; none?: string }) {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/_site/results?days=7", { headers: { Accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { ok?: boolean; count?: unknown } | null) => {
        if (!live || !body || body.ok !== true || typeof body.count !== "number") return;
        setCount(body.count);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  if (count === null) return null;
  if (count === 0 && none) {
    return (
      <p className="plan-note plan-trust" data-results-count="0">
        {none}
      </p>
    );
  }
  return (
    <p className="plan-note plan-trust" data-results-count={count}>
      <strong>{count.toLocaleString("en-US")}</strong> {count === 1 ? one : many}
    </p>
  );
}
