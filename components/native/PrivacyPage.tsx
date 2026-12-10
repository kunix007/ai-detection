import type { NativeRouteProps } from "./registry";
import { LegalPage } from "./LegalPage";

export function PrivacyPage(props: NativeRouteProps) {
  return <LegalPage {...props} />;
}
