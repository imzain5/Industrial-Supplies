# Design library

React/Tailwind components the client supplied (mostly from 21st.dev), kept for future pages. The live site is static HTML/CSS/JS, so each one is ported to vanilla JS when it is used.

| Component | Source files | Where it is used |
| --- | --- | --- |
| Product rail gallery (`ClothingRailHero`) | `product-rail-gallery/` | Its pendulum "rail" physics is ported into the enquiry panel (`buyer.js` / `rfq.css`): every enquiry line hangs as a tag on a steel rail, and the tags swing when the pointer brushes the rail. The full gallery (turning garments, lift-to-inspect) is still free for a future collection page. |
| Frosted folder lookbook | ported directly | `product.js` technical file (`#pd-folder`) on pipes, butt-weld fittings, flanges, forged fittings, round bars and valves. |

`INTEGRATION.md` in each folder holds the original integration notes that came with the component.
