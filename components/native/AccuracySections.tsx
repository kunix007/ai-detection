// Homepage expansion for "is ai detection accurate". Facts already stated in
// content/home.json (the limits section, the score table, the FAQ) are not
// restated here. Prices come from the plan contract, never typed by hand.
// Paid plans stay "Coming soon": this site launches free first, with no
// checkout control and no link into /api/pay.

import Link from "next/link";
import { formatUsd, planTier } from "@/lib/plan-contract";

function Price({ amount }: { amount: number }) {
  return <span>{formatUsd(amount)}</span>;
}

export default function AccuracySections() {
  const free = planTier("free");
  const pro = planTier("pro");
  const proYear = planTier("pro-annual");
  const teacher = planTier("teacher");
  const teacherYear = planTier("teacher-annual");

  return (
    <>
      <section className="section-block" id="is-ai-detection-accurate">
        <div className="section-copy">
          <h2>Is AI detection accurate? The short answer</h2>
          <p>
            Accurate enough to point at a passage, not accurate enough to settle
            who wrote it. The percentage on this page is the classifier&apos;s
            estimate of how predictable the wording is, and that estimate moves
            when you change a few sentences and run the same text again. If two
            runs of one draft disagree, the disagreement is the answer: the
            number is a lead, and the sentences beside it are what you act on.
          </p>
        </div>
      </section>

      <section className="section-block" id="why-false-positives">
        <div className="section-copy">
          <h2>Why false positives happen</h2>
          <p>
            A false positive here is a human sentence the classifier calls
            machine-like. The usual cause is not a bug in the score; it is a
            sentence that is easy to predict. Stock openers, a list of three
            balanced clauses, and a paragraph that never varies its rhythm all
            look like the text the model was trained to recognise, even when a
            person typed every word.
          </p>
          <p>
            Formal writing is the other trap. A methods paragraph, a lab report,
            and a policy memo are supposed to be uniform, so they score higher
            than a diary entry of the same length. When a flag lands on that
            kind of sentence, read the wording, not the percentage, and rewrite
            the sentence if the voice is not yours.
          </p>
        </div>
      </section>

      <section className="section-block" id="why-false-negatives">
        <div className="section-copy">
          <h2>Why false negatives happen</h2>
          <p>
            A false negative is machine text the classifier lets through. The
            common cause is editing after generation: a person swaps the
            openers, breaks a long sentence in two, and drops in a detail only
            they would know. The model then sees mixed signals and the overall
            percentage drops, while one or two sentences still flag.
          </p>
          <p>
            Short inputs miss the other way. A caption, a title, or a single
            sentence does not give the classifier enough pattern to lean either
            direction, so a clean score on a tweet-length line means almost
            nothing. Paste the surrounding paragraph before you trust a low
            number.
          </p>
        </div>
      </section>

      <section className="section-block" id="percentage-is-a-lead" data-shipsite-paywall="accuracy">
        <div className="section-copy">
          <h2>Treat the percentage as a lead, not a verdict</h2>
          <p>
            Once the check has named the sentences, the useful next step is a
            file you can hand to someone else: the flagged lines, the overall
            percentage, and the date, kept so you can compare the next draft.
            That is where the free check on this page stops. Free keeps{" "}
            {free.limits.documentsSaved ?? 0} saved documents and{" "}
            {free.limits.reportsExported ?? 0} exported reports, and it keeps no
            history of earlier runs.
          </p>
          <p>
            Pro, at <Price amount={pro.priceUsd} /> a month (or{" "}
            <Price amount={proYear.priceUsd} /> a year), is where that lead
            becomes something you can keep: {pro.usagePerMonth} a month,{" "}
            {pro.limits.historyDays} days of history, and a flagged PDF or DOCX
            you can hand over. The first month is{" "}
            <Price amount={pro.introPriceUsd ?? pro.priceUsd} />. Teacher, at{" "}
            <Price amount={teacher.priceUsd} /> a month or{" "}
            <Price amount={teacherYear.priceUsd} /> a year, is the same idea
            for a course: {teacher.usagePerMonth} a month and{" "}
            {teacher.limits.historyDays} days of history. Paid subscriptions
            are not on sale right now — Coming soon. The{" "}
            <Link href="/pricing/">pricing page</Link> lists what each plan
            adds once they are.
          </p>
        </div>
      </section>

      <section className="section-block" id="check-a-known-text">
        <div className="section-copy">
          <h2>Check it yourself: run a text you already know</h2>
          <p>
            The only calibration that matters is one you can see. Paste a
            paragraph you wrote, note which sentences flag, then paste a
            paragraph you generated and did not edit. The gap between those two
            runs is what this detector can actually see on your kind of
            writing. If the gap is small, do not use the percentage to decide
            anything about a third text.
          </p>
          <p>
            <a className="btn btn-primary" href="#check">
              Analyze this text
            </a>
          </p>
        </div>
      </section>
    </>
  );
}
