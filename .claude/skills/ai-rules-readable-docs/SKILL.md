---
name: ai-rules-readable-docs
description: Use when creating or editing a Markdown document meant for a person to read (spec, plan, design doc, report, trial or meeting notes, review, proposal), or when a hook says a .md file has no matching .html or a stale one.
---
<!-- Managed by ai-rules. Do not edit; overwritten on sync. -->

# Readable docs: every human .md gets an .html beside it

People do not read long Markdown. Each human-facing `.md` gets a one-file HTML page next to it
that shows what matters with diagrams, tables and short sections. The `.md` stays the full
source of truth; the `.html` is the version a person reads first.

## Which files

| Gets an .html | Never gets one |
|---|---|
| Specs, plans, design docs, reports, trial notes, reviews, proposals, meeting notes, any `.md` written for a person | `README*`, `CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md`, `GEMINI.md`, `SKILL.md`, `MEMORY.md` |
| Short ones too: length is not a reason to skip | Anything under `.claude/`, `memory/`, `rules/`, `skills/`, `.github/`, `node_modules/` |
| | A `.md` that contains the line `<!-- no-html -->` (the user's opt-out) |

## Naming and sync

- `docs/x/name.md` gets `docs/x/name.html`, same folder, same base name.
- Same language as the `.md`; set `<html lang>` to match.
- The two stay in step. Every time the `.md` changes, update the `.html` in the same turn,
  before the final report. Small `.md` change: edit only the matching part of the `.html`.
  Large change: rebuild the page from the template.
- Commit them together when the `.md` is committed.
- The `.html` holds nothing that is not in the `.md`. New facts go into the `.md` first.

## The page, in this order

Start from `.claude/skills/ai-rules-readable-docs/template.html` (copy it, delete its top comment, fill the REPLACE blocks, delete
blocks you do not use). Diagram shapes: `diagrams.md` in the same folder.

1. **Header**: kind (Spec, Plan, Report...), title, one-sentence lede, date, status pill, source file name.
2. **Summary box**: 3 to 5 bullets. A reader who stops here knows the decision, result or ask.
3. **Key numbers** (only if the `.md` has real numbers): stat cards.
4. **One section per topic**, numbered, each a card. Inside a section, pick the form by content:

   | Content | Form |
   |---|---|
   | Steps, flow, architecture, states, timeline, branches | Inline SVG diagram (`diagrams.md`) |
   | 3+ items with the same attributes (options, files, risks, results) | Table |
   | Ordered actions | `ol.steps` |
   | 2 to 4 options or parts side by side | `.cards` |
   | A decision, risk, blocker or warning | `.callout` (`ok`, `warn`, `bad`) |
   | Pass / fail / status per item | `.pill ok/warn/bad` in a table cell |
   | Long lists, edge cases, raw detail | `<details>` |

   Prose in a section: 1 to 3 short paragraphs of 1 to 3 sentences.
5. **Footer**: link to the `.md` and the update date.

Every page with a flow, a system or a sequence in its `.md` has at least one diagram.
A page reads in 2 to 3 minutes; the rest lives in the `.md` or in `<details>`.

## Hard rules for the file

- One self-contained file: CSS inline, diagrams as inline `<svg>`. No CDN, no web fonts, no
  remote images, no scripts loaded from the network, no Mermaid (it needs a downloaded library).
- Colors only through the template's CSS variables and `.d-*` classes, so dark mode works.
- `<meta name="source-md" content="name.md">` stays in the head.

## Check before reporting

1. Open the `.html` (browser pane, or `start name.html`) and look at it: diagrams render, no
   text overflows a box, the table fits or scrolls.
2. `grep -nE '(src|href)="https?://' name.html` finds nothing, except plain links meant for the reader.
3. Every number, name and decision in the page appears in the `.md`.
4. Tell the user both paths: `name.md` (full) and `name.html` (read this first).

## Common mistakes

| Mistake | Instead |
|---|---|
| The `.md` copied into HTML paragraph by paragraph | Summary first, then tables, diagrams, cards; prose only to connect them |
| Diagram drawn as ASCII art in `<pre>` | Inline SVG with `.d-*` classes |
| `.md` updated, `.html` left as it was | Update the `.html` in the same turn |
| Facts added to the page only | Add to the `.md`, then reflect in the page |
| Fixed hex colors in the SVG | `.d-box`, `.d-box-accent`, `.d-line`, `.d-text` ... |
