// Real sample texts behind the detector's "Try a sample" chips. The three
// human samples are public-domain prose (credited; no rights reserved); the
// three AI-style samples are composed for this site to show what flagged
// writing looks like, and are labelled as such. Clicking a chip fills the box
// and runs the check.

export type SampleKind = "human" | "ai";

export type SampleText = {
  id: string;
  kind: SampleKind;
  /** ui-strings key of the chip's short label */
  titleKey: string;
  /** credit line shown under the result when this sample was checked */
  credit: string;
  text: string;
};

const AI_CREDIT =
  "AI-style sample: composed for this site to demonstrate typical model phrasing; not a specific model's output.";

export const SAMPLE_TEXTS: SampleText[] = [
  {
    id: "human-boat-trip",
    kind: "human",
    titleKey: "sampleHuman1",
    credit: "Jerome K. Jerome, Three Men in a Boat (1889). No rights reserved.",
    text: `There were four of us—George, and William Harris, and I, and Montmorency. We were sitting in my room, smoking, and talking about how bad we were—bad from a medical point of view I mean, of course.\n\nWe were all feeling seedy, and we were getting quite nervous about it. Harris said he felt such extraordinary fits of giddiness come over him at times, that he hardly knew what he was doing; and then George said that he had fits of giddiness too, and hardly knew what he was doing.`,
  },
  {
    id: "human-novel-opening",
    kind: "human",
    titleKey: "sampleHuman2",
    credit: "Jane Austen, Pride and Prejudice (1813). No rights reserved.",
    text: `It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.\n\nHowever little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughters.`,
  },
  {
    id: "human-family-scene",
    kind: "human",
    titleKey: "sampleHuman3",
    credit: "Louisa May Alcott, Little Women (1868). No rights reserved.",
    text: `"Christmas won't be Christmas without any presents," grumbled Jo, lying on the rug.\n\n"It's so dreadful to be poor!" sighed Meg, looking down at her old dress. "I don't think it's fair for some girls to have plenty of pretty things, and other girls nothing at all," added little Amy, with an injured sniff.\n\n"We've got Father and Mother and each other," said Beth contentedly from her corner.`,
  },
  {
    id: "ai-work-communication",
    kind: "ai",
    titleKey: "sampleAi1",
    credit: AI_CREDIT,
    text: `In today's fast-paced business environment, effective communication plays a vital role in organizational success. It is important to note that clear messaging not only reduces misunderstandings, but also fosters a culture of collaboration across teams. Furthermore, by leveraging modern collaboration tools, companies can streamline workflows and unlock new levels of productivity.`,
  },
  {
    id: "ai-remote-work",
    kind: "ai",
    titleKey: "sampleAi2",
    credit: AI_CREDIT,
    text: `Remote work has fundamentally transformed the modern workplace, offering numerous benefits for both employees and employers. Not only does it eliminate lengthy commutes, but it also enhances work-life balance and employee satisfaction. Moreover, organizations that embrace flexible arrangements often report increased productivity, improved retention rates, and access to a broader talent pool. In conclusion, remote work represents a testament to how technology continues to reshape professional life.`,
  },
  {
    id: "ai-health-advice",
    kind: "ai",
    titleKey: "sampleAi3",
    credit: AI_CREDIT,
    text: `When it comes to maintaining a healthy lifestyle, a holistic approach is essential. A balanced diet rich in whole foods serves as the foundation for overall wellness, providing the nutrients your body needs to thrive. Additionally, staying hydrated and prioritizing quality sleep are crucial factors that underscore the body's natural healing abilities. Ultimately, small, consistent habits pave the way toward long-term health and vitality.`,
  },
];

/** The input the home page's tool opens with (the checker's standing example). */
export const DEFAULT_PRESET_TEXT =
  "The committee met on Tuesday and approved the draft budget without amendment.";

/** The sample the free-detector page's sheet opens with (a human-written passage). */
export const FREE_PAGE_PRESET_ID = "human-boat-trip";
