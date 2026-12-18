# varbatim

A multiplayer design token game that creates variables from adjectives and color swatches into Tailwind CSS or Carbon design tokens.
- Live Prototype: [varbatim demo](https://cixd2015-6015.github.io/project2-togglefairy/)
- Figma Design File: [Project 2 x Sprint Figma File](https://www.figma.com/design/Kl3oi0FHcWpCnvb1LwhMBb/Project-2-x-Sprint?node-id=0-1&t=tcyBFb4uqJq5hPxV-1)
- FigJam Exploration Board: [Project 2 x Sprint FigJam File](https://www.figma.com/board/LaFJgjqh2VecLpEhaJzwCk/Project-2-x-Sprint-Workspace?node-id=0-1&t=F5hjboVZRnPDHzW2-1)

## Overview

Varbatim was built to demystify the token/variable creation process. In addition to the advocacy half of this, I made this game for designers or developers to play something quickly to understand their own vocabularies. All designs were created in Figma then connected to its MCP. 

## How this game works

1. Lobby & Settings (index.html): Create or join a room, set round duration (20s, 30s, 50s), choose a design system (Tailwind or Carbon), and toggle in-game scale guides.
2. Round 1 — Adjective Selection (round-1.html): Pick a descriptive adjective prompt while other players' picks lock out in real time.
3. Round 2 — Color Selection (round-2.html): Choose a base color to pair with your prompt.
4. Round 3 — Swatch & #HEX Match (round-3.html): Select a swatch from a 5-column palette to generate its #HEX value.
5. Round 4 — Primitive Token Naming (round-4.html): Write a valid primitive color token ([color]-[value]) following Tailwind (50–950) or Carbon (10–100) scale conventions, with live syntax validation.
6. Round 5 — Semantic Token Mapping (round-5.html): Map your primitive token to a semantic role ([category]-[role] or [property]-[intent]) and preview it live on a sample UI component.
7. Results Reveal (results.html): Watch both player chains (Chain A and Chain B) animate step-by-step from initial adjective to final UI card.

## Responsive & Keyboard Accessibility

- Mobile-friendly
- Keyboard friendly (just make sure you press Tab)

## Project Structure

- index.html — Landing page, How to Play carousel, and Create/Join game lobby
- round-1.html — Round 1: Adjective prompt selection
- round-2.html — Round 2: Base color selection
- round-3.html — Round 3: Color swatch and #HEX value match
- round-4.html — Round 4: Primitive token naming and syntax validation
- round-5.html — Round 5: Semantic token mapping and live UI card preview
- results.html — End-of-game Chain A and Chain B animated reveal
- style.css — Two-tier design tokens (primitives and semantic), typography scale, and responsive mobile rules
- script.js — Game state, timers, token validation, reveal animations, and keyboard navigation
