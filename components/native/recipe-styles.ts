// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>;
// the platform ships no stylesheet of its own, so the site's look is this
// recipe and the styles its engineer writes. Rules that fetch, execute or
// cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#14342C;--surface:#F4F1E6;--text:#F4F1E6;--ink:#1C1915;--accent:#C6F24E;--secondary:#E7F7A8;--heading-font:'Source Serif 4',Georgia,serif;--font:'Atkinson Hyperlegible',Georgia,sans-serif;}html,body{background:var(--background);color:var(--text);font-family:var(--font);font-size:18px;line-height:1.6;}h1,h2,h3{font-family:var(--heading-font);font-weight:600;text-wrap:balance;}p,li{text-wrap:pretty;}a:focus-visible,button:focus-visible{outline:2px solid var(--accent);outline-offset:2px;}@media (prefers-reduced-motion:reduce){*{transition:none !important;animation:none !important;}}";
