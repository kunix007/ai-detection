import { LegalArticle } from "./LegalArticle";

export default function PrivacyPage({ content, config }: { content: unknown; config: unknown }) {
  return <LegalArticle content={content} config={config} path="/privacy/" />;
}
