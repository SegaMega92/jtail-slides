# Jtail diagram style guide

Local project profile. Source of layout, type and visual references: [DESIGN.md](../../../../DESIGN.md). For chart selection, diagram geometry and motion timing, use the unmodified type references in this skill. [Upstream technical guidance](style-guide-upstream.md) includes the contrast tests and detailed geometry examples.

## Tokens

| Role | Light | Dark |
|---|---|---|
| paper | #F2F2F0 | #111511 |
| paper-2 | #FFFFFF | #23332B |
| ink | #111511 | #F2F2F0 |
| ink-strong | #111511 | #111511 |
| muted | #535E56 | #BBC4BB |
| soft | #59635D | #A6B2A8 |
| rule / rule-solid | #C6CDC6 / #717C72 | #3A493E / #8C998E |
| accent for text and arrows | #284E3C | #ECFF19 |
| accent-tint or hero fill | #ECFF19 with ink-strong text | #ECFF19 with ink-strong text |
| link | #574389 | #C6B7EE |

## Typography

Geologica for headings, labels and quantities; tabular numerals for changing totals. Use sentence case for Russian labels. A slide title, a value and a secondary label should have distinct scale and weight. See the reference economics slide for the type scale.

### Font source

Font source: local embedded WOFF2 from library/fonts/Geologica.woff2. The deck builder resolves asset markers. Prefer an inherited Geologica stack in inline SVG.

## Stroke, radius, spacing

Align nodes and connector attachments to one grid. Keep lines quieter than nodes, express flow with one consistent arrow direction, and test text and arrow contrast against the actual fill. Use a plain light surface on the warehouse slide. Select the closest approved example in the deck before adapting a generic diagram template.

## Node type → treatment

One primary node can carry the brand accent. Supporting shops use distinct, quieter fills. Data comparisons share a baseline and scale. Reveal the amount and the event together. For simultaneous flows test label and path collisions in the busiest frame.
