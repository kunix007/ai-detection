import type { NativeRouteProps } from "./registry";
import { LegalPage } from "./LegalPage";
import { CopySection } from "./PageSections";

export function PrivacyPage(props: NativeRouteProps) {
  return (
    <LegalPage {...props}>
      {props.content.sections.map((section) => (
        <CopySection key={section.id} section={section} />
      ))}
    </LegalPage>
  );
}
