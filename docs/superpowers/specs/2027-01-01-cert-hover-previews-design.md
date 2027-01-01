# Certificate hover previews: design

Approved by the owner on 2027-01-01 (short design, small change).

## Intent

On experience.md, hovering a Claude certification shows the certificate itself, the same way the CV link previews the CV, and clicking it opens Anthropic Academy's verification page so a visitor can confirm it is real.

## Goals

- Hovering a certification name opens the existing LinkPreview card with that certificate, sized to the certificate's proportions so nothing is cropped.
- Clicking opens the certificate's verification page (verify.skilljar.com/c/<id>) in a new tab. On a touch screen a tap does the same, as the CV link already does.
- "Introduction to subagents" (Anthropic, Jun 2026), which LinkedIn lists but the site did not, joins the list as the newest entry.

## Non-goals

- No change to the CV, LinkedIn, or any other page.
- No new popup component: this reuses LinkPreview.

## Anti-goals

- A certification must not react to hover or clicks before its name has finished typing in. This is the same rule as the TerminalStyles description link.
- The pictures must stay small enough not to slow experience.md down.

## Approaches

1. **LinkPreview with a rendered picture of each certificate (chosen).** It matches the CV and TerminalStyles popups, shows the real certificates, and the files are small and static.
2. **A live preview of the verification page.** It would be slow, depend on an outside service, and show the whole page rather than the certificate.
3. **Home-made certificate cards.** These would not be the real certificates.

## Decided

- **Pictures:** rendered from the five official certificate PDFs on the verification pages, stored as WebP at twice the card size in `public/certs/`.
- **Titles, dates and links** as the verification pages give them, newest first, then the site's existing order:

  | Title | Date | Verification page |
  |---|---|---|
  | Introduction to subagents | Jun 2026 | https://verify.skilljar.com/c/d6ia5bnsxvs4 |
  | Model Context Protocol: Advanced Topics | Feb 2026 | https://verify.skilljar.com/c/xjqpnkw35afc |
  | Introduction to Model Context Protocol | Feb 2026 | https://verify.skilljar.com/c/x9dv4ys6mrhk |
  | Claude Code in Action | Jan 2026 | https://verify.skilljar.com/c/w54pnzj343bu |
  | Claude 101 | Feb 2026 | https://verify.skilljar.com/c/bxmty8hsg3q7 |

## Left to the builder

- The card size: about 240 px wide, with the height taken from the PDF's page ratio.
- The link styling: the theme's link class, so it follows all 20 styles.
- Where the certification list lives in code, and the shape of the test.
