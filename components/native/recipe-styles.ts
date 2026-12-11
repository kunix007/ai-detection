// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#16315C;--surface:#F4F1E8;--text:#1C1A16;--accent:#16315C;--secondary:#C8F24E;--on-accent:#F4F1E8;}html,body{background:var(--background);color:var(--surface);}body{font-family:Figtree,\"Segoe UI\",sans-serif;line-height:1.6;}h1,h2{font-family:\"Source Serif 4\",Georgia,serif;font-weight:600;}";
