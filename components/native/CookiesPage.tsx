import type { NativeRouteProps } from "./registry";
import { LegalPage } from "./LegalPage";

export function CookiesPage(props: NativeRouteProps) {
  return <LegalPage {...props} />;
}
