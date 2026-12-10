import type { NativeRouteProps } from "./registry";
import { LegalPage } from "./LegalPage";

export function TermsPage(props: NativeRouteProps) {
  return <LegalPage {...props} />;
}
