import { LegalArticle } from "./LegalArticle";

export default function CookiesPage({ content, config }: { content: unknown; config: unknown }) {
  return <LegalArticle content={content} config={config} path="/cookies/" />;
}
