// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
//
// Only the pair that actually paints is declared here: light ink on the navy
// desk. The paper's own background and ink live in app/design.css (--paper,
// --ink), so no token is set for one ground and then used on another.
export const recipeStyles: string =
  ":root{--background:#16315C;--text:#F1EEDF;--text-muted:#C6D0E2;--line:#3E5B84;--accent:#16315C;--on-accent:#F4F1E8;--radius:8px;--radius-control:4px;}" +
  "html,body{background:var(--background);color:var(--text);}" +
  "body{font-family:Figtree,\\\"Segoe UI\\\",sans-serif;line-height:1.6;}" +
  "h1,h2{font-family:\\\"Source Serif 4\\\",Georgia,serif;font-weight:600;}";
