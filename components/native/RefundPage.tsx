import { LegalArticle } from "./LegalArticle";

export default function RefundPage({ content, config }: { content: unknown; config: unknown }) {
  return <LegalArticle content={content} config={config} path="/refund/" />;
}
