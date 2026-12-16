# Industrial Supplies | Website working agreement

## Release boundaries

- Treat `main` as production. Never push to it, merge a PR, enable auto-merge, promote a Vercel deployment or change production settings. The owner reviews the preview and merges manually.
- For a review or a request to explain first, report findings and wait for a go-ahead before editing. Approval to implement means preview only.
- Check the latest remote `main`, current branch, working changes and relevant open PRs. Start isolated work from current main on a fresh branch, or continue the explicitly requested preview branch. Preserve concurrent edits. Do not force-push, reset someone else's work or silently resolve conflicting requirements.
- Open a draft PR for requested changes. Check the file list and Vercel status against the latest PR commit. Share the actual preview URL, affected routes, PR link, tests and any limitations. Distinguish a successful build from a browser check. If no preview is available, say so.
- Leave the five retired design experiments in PRs #40–44 closed. Do not reuse their branches, styles or layouts. The existing site is the design baseline.

## What to protect

Industrial Supplies serves procurement teams and engineers in the UAE and wider region. Help them identify a material, verify relevant information and submit a clear enquiry. Prioritise industrial credibility, legible specifications and a clear path to sales.

- Keep the original navy, warm ivory, orange accents, type hierarchy and generous photography. Reuse existing styles and components. Use Aramco and ADNOC as references for scale and restraint. Avoid generic dashboard styling, decorative counters and unsolicited theme changes.
- Preserve the truck film as the only homepage hero film, its poster and controls, the integrated navigation, Home before About and the product dropdown. Keep Who we are at full image size and Sectors we serve in their existing positions. Preserve the original product grid and place the Engineering Studio after it.
- Keep clients and contractors visible by default with Show fewer available. Retain the regional globe, HF experience, Inside the unit, heritage, Current Opportunities and all existing navigation paths. Add features without removing existing functionality unless expressly requested.
- Respect the Sharjah location and 1993 founding date. Use Dubai imagery for regional atmosphere only where geographically honest. Keep UAE details understated. Do not invent milestones, endorsements, testimonials, certifications or project data. Leave project records alone unless the task covers them.

## Products and enquiries

- Use pipes, butt-weld fittings, flanges, forged fittings, valves and round bars as the studio photography benchmark. Aim for four distinct views per new gallery including a hero, alternate angle, macro and wider composition. Match the neutral background, lighting, crop and metal finish. Keep approved images unless asked to replace them.
- Check geometry, bores, bolt patterns, threads, markings and proportions against supplied references. Treat generated images and illustrative 3D models as illustrations. Never infer technical ratings from them. Verify specifications from authoritative sources, record sources in the PR and flag uncertainty. Distinguish standard dimensions from confirmed stock.
- Preserve search, quick view, comparison, saved items, 3D controls, product detail links and RFQ entry points. Protect quantities, units, specifications, attachments, drafts and existing export and contact options. Test with synthetic data and mocked submission. Do not send real enquiries or messages during QA.

## Implementation and review

- Inspect the affected HTML and its script order first. The site uses static pages and shared scripts. Check `app.js`, `products-index.js`, `buyer.js`, `experience.js` and page-specific files as relevant. Avoid unrelated formatting of compact HTML. Respect the content security policy in `vercel.json`. Keep credentials and private data out of public files.
- Review `translations.js` and `language.js` for customer-facing changes. Provide English and Arabic together, including dynamic content, errors and accessible names. Keep language switching directed to the selected language's homepage. Verify RTL layout, mixed-direction dimensions and product codes, and equivalent typography without clipping.
- For code changes run `node --test docs/*.test.cjs` from the repository root and targeted checks. Check the diff for unintended changes. For visual work compare before and after on desktop and mobile in both languages. Inspect the rendered page, including scroll states, dropdowns, dialogs, touch targets, focus, keyboard navigation and reduced motion where relevant.
- Keep the initial page usable while media loads. Optimise images, defer heavy 3D work and preserve static fallbacks. Check for overflow, missing assets, console errors and broken links. For buyer changes test a multi-item enquiry through review without submitting.
- Report exactly what was exercised. Identify unresolved issues and assumptions. Keep changes focused enough for an independent review and rollback.
