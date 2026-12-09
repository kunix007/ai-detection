import { LegalArticle } from "./LegalArticle";

export default function TermsPage({ content, config }: { content: unknown; config: unknown }) {
  return <LegalArticle content={content} config={config} path="/terms/" />;
}
