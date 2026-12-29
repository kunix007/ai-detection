import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import { HomePage } from "./HomePage";
import { AiDetectorForStudentsPage } from "./AiDetectorForStudentsPage";
import { AboutPage } from "./AboutPage";
import { AiDetectorForTeachersPage } from "./AiDetectorForTeachersPage";
import { ContactPage } from "./ContactPage";
import { CookiesPage } from "./CookiesPage";
import { FreeAiDetectorPage } from "./FreeAiDetectorPage";
import { PricingPage } from "./PricingPage";
import { PrivacyPage } from "./PrivacyPage";
import { RefundPage } from "./RefundPage";
import { TermsPage } from "./TermsPage";
import { TurnitinAiDetectorPage } from "./TurnitinAiDetectorPage";
import { CanvasAiDetectorPage } from "./CanvasAiDetectorPage";
import { ChatGptDetectorPage } from "./ChatGptDetectorPage";
import { AiDetectorForEssaysPage } from "./AiDetectorForEssaysPage";
import { AiDetectorForPdfDocxPage } from "./AiDetectorForPdfDocxPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/ai-detector-for-students/": AiDetectorForStudentsPage,
  "/ai-detector-for-essays/": AiDetectorForEssaysPage,
  "/canvas-ai-detector/": CanvasAiDetectorPage,
  "/chatgpt-detector/": ChatGptDetectorPage,
  "/ai-detector-for-pdf-docx/": AiDetectorForPdfDocxPage,
  "/about/": AboutPage,
  "/ai-detector-for-teachers/": AiDetectorForTeachersPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/free-ai-detector/": FreeAiDetectorPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund/": RefundPage,
  "/terms/": TermsPage,
  "/turnitin-ai-detector/": TurnitinAiDetectorPage,
};

