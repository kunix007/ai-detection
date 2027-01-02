// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#0B2B26;--surface:#163832;--text:#F3F1EA;--accent:#B4234A;--secondary:#F7F4EC;--on-accent:#FFFFFF;--sheet:#F7F4EC;--ink:#1C1915;--radius:8px}html,body{background:var(--background);color:var(--text);font-family:\"Atkinson Hyperlegible\",sans-serif}h1,h2,h3{font-family:\"Source Serif 4\",Georgia,serif;font-weight:600}.ss-tool{background:var(--sheet);color:var(--ink)}.ss-section{color:var(--text)}.ss-primary{background:var(--accent);color:var(--on-accent);min-height:48px;border:none;border-radius:8px;font-weight:600}.ss-primary:focus-visible,a:focus-visible,button:focus-visible,textarea:focus-visible,input:focus-visible{outline:3px solid #F3C15A;outline-offset:3px}@media (prefers-reduced-motion:reduce){*{transition:none!important}}";
