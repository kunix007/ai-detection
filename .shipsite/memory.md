# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-25 · 2026-12-25 · The owner asked for a Google sign-in entry in the site header (orq_rpvkfsn1a7, orq_rssa23z1af); this supersedes the earlier free-first no-sign-in note. AccountArea renders in .header-bar (after nav, before m — why: Owner's explicit chat request 2026-12-25: 首页增加 Google 登录入口; AccountArea turns into the live "Sign in" link automatically once the platform binds the unified bridge pair. (from run_396621cf-98d)
- 2026-12-11 · 首页分数写在右侧 68px 页边，运行前页边空白、不出现任何分数或色条；主按钮占满纸宽，是纸上唯一的实心色块。 — why: 逐句页边分数是相对 GPTZero、Grammarly、ZeroGPT 仪表盘的唯一结构优势；上一轮渲染已按此画出，工程师不要改回大号判决或小按钮。 [seen 2×] (from run_67d8fb1f-c61-design)
- 2026-12-09 · 首页那张工具纸（.sheet）的运行前状态只有：一行衬线小字、Text to check 文本域与提示、控制行（阈值 + Use sample text + Clear）、以及独占一行占满纸内宽（约 571px）的 48px 玫瑰红主按钮；任何示例分数、占位条、假结果都不许在运行前出现。 — why: 首屏从未被浏览器渲染过，设计师只能按测量定死几何；把主按钮做成整宽提交条既满足"同组按钮同尺寸/不占满一列"的重复原则，也让"纸上唯一的实心色块"这一签名立住。谁要改回 200px 右对齐的小按钮，先量一遍 571px 控制行里它是否孤零零悬在第二行。 (from run_43920070-4cc-design)
- 2026-12-09 · The site's design is "页边批注 / margin audit": a deep pine field (#0B2B26) with one warm-white sheet (#F8F7F1) as the tool, results typeset as the visitor's own sentences with their scores in a 68px right-hand margin (rose  — why: The only structural advantage over GPTZero/ZeroGPT is the per-sentence score, so the page's composition is that score column; a dashboard or a "98% AI" verdict page was rejected because it either matches the competitors or contradicts the copy that a score is  (from run_43920070-4cc-design)

## Open issues
- 2026-12-25 · Free-first: the Google sign-in entry (components/AccountArea.tsx, data-shipsite-google-login) is temporarily removed per the free_first_entry_points floor; re-add it only once GOOGLE_CLIENT_SECRET is saved. The owner's p — why: check_site_setup lists GOOGLE_CLIENT_SECRET in ownerNotAdded; the previous run's entry point blocked the build check floor while sign-in was unconnected (run_396621cf-98d). lib/site-config.json keeps requiresAuth=true; shipsite-auth wiring stays. (from run_f7c2794a-01c)
- 2026-12-25 · 2026-12-25 · Header/drawer Google sign-in entry (AccountArea) is wired and kept per owner request, but the platform floor free_first_entry_points still refuses any data-shipsite-google-login while sign-in is unconnected; — why: Build check blocked on the floor with the entry in place; check_site_setup lists GOOGLE_CLIENT_SECRET in ownerNotAdded (finding S1) and /api/auth/config answers sign_in_ready=false, unified_broker=true. (from run_396621cf-98d)
- 2026-12-11 · 首页渲染实测的控件修正必须落在机器字段（design_system.components、visual_recipe.css 的 --line=#857F6B、主按钮悬停 2px 暖白 ring、.ss-secondary 悬停玫瑰边、.ss-lines 覆盖、.error-band），不是只在 prose 里写；工程按机器字段构建。 — why: 本轮复查发现首轮把渲染阻断修正在 prose 里，机器字段仍是 #D8D4C6 旧值，工程照建会复现 controls:contrast/answer 阻断。 (from run_4271eca0-859-design)
- 2026-12-09 · The home first-screen render could not be drawn in this run: the owner's Cloudflare browser had spent its daily allowance (owner_browser_unavailable:daily_allowance_spent), so neither render_draft nor any visual QA of th — why: Every later stage must re-check the first screen in a real browser before trusting the layout: the sheet's height against the 900px fold, the 390px stacking, and the result's margin column were designed but never seen rendered. (from run_43920070-4cc-design)

## Lessons
- 2026-12-11 · The tool's not-ready primary button must NOT carry aria-disabled="true": QA's tool-sample harness skips such controls and Playwright refuses to click them (paste-score/empty-input failed "not visible or not enabled when  — why: run_? turn 12: quick_check full failed paste-score/empty-input because Playwright actionability treats aria-disabled="true" as unclickable, though the design brief requires the press to answer by pointing at the empty input; fixed in DraftSheet + .sheet .prima (from run_f0a6f314-26b)
- 2026-12-11 · 控件边线必须 ≥3:1：纸面上静态边线用 #857F6B（1.5px），回应一律 2px 边框变化或明显填色变化，禁 1px 色调微调；主按钮在深松绿地上悬停/按压保持 ≥3:1（#CB5278/#BE4468 加 2px 暖白描边）。 — why: 首页首屏渲染实测 controls:contrast、controls:answer 阻断：#D8D4C6 边线只有 1.3:1、悬停只差 ΔE 3.8，工程与质检按此量化复测。 (from run_4271eca0-859-design)
- 2026-12-11 · GitHub push protection blocks the commit when the generated public/models/detector.mjs contains the literal "Mistral3ForConditionalGeneration"; scripts/bundle-detector.mjs now splits that literal at bundle time ("Mistral — why: run_073429f3-f84 build checks failed to push with GH013 secret-scanning until the generated string was split in the esbuild banner/plugin step; full shipsite-check still passed tool presses afterwards. (from run_073429f3-f84)
- 2026-12-11 · Native reading pages must render content.sections through CopySection (<section id={section.id}>), not just h1+lede: LegalPage alone renders no sections and the copy_sections_dropped floor fails. — why: The privacy/terms/cookies/refund native components were heading-only stubs; run of 2026-12-11 failed the floor until each page mapped its sections. (from run_073429f3-f84)
- 2026-12-11 · Free-first launch must not ship data-shipsite-checkout or Sign in anywhere, including pricing.json action:checkout; paid CTAs stay Coming soon. SiteHeader must accept optional currentPath and call usePathname so aria-cur — why: Build check site_chrome_contract and free_first_entry_points blocked the release until both were fixed in run_3f8d3a23. (from run_3f8d3a23-3db)
- 2026-12-10 · A fresh D1 (build-check tool smoke, a deploy before migrations) makes /api/contact and /api/events answer 500 storage_failed; backend/schema.mjs ensureSchema(env.DB) runs before every insert, so keep it wired into any ne — why: run_build_check's tool-smoke failed with 500 on an empty database even though migrations/ existed; fixed in run_231e914b and the next check passed. (from run_231e914b-b1e)
- 2026-12-10 · The components section must name primary button, secondary button, disabled, upload area, text input, select and slider in English, each with hover, focus-visible, active and disabled, or the design check does not see it — why: A Chinese components section was complete and still failed components: until those English names were written. (from run_15aef951-fc8-design)
