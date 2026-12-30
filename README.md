# Akhil Vanga’s portfolio

A Next.js portfolio with two product case studies, a React component library, Product Planner and Drift.

## Run locally

Use Node.js 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [the portfolio](http://127.0.0.1:3000) or [play Drift](http://127.0.0.1:3000/drift). The dev and build commands compile the design system workspace first. Drift runs without API keys. See `.env.example` for services used by Product Planner. Keep local credentials in `.env.local`.

## Design system and AI playground

Open [the playground](http://127.0.0.1:3000/design-system#playground) in the dev server. Flights, invoice review, appointments, team workload and access work entirely in the browser. Compare a month of fares or five nearby dates, check a disputed invoice, book an available time, assign tickets within capacity or review access permissions. Decisions links each choice to its catalog entry. Checks scans the visible preview with axe. Code shows the example’s TSX and styles, or React starter code for an AI-generated screen.

**Custom generation** uses Planner’s OpenAI configuration, privacy checks, verification and request limits. Only the description is submitted as task content. The model describes one screen with up to seven fields and one optional data display. The server validates the response and can retry once. The browser selects React components from a fixed set. It never executes generated code or submits transactions. The public playground does not depend on a running Storybook server.

**Component guidance** lives in `src/lib/component-registry.json`. The [JSON endpoint](http://127.0.0.1:3000/design-system/registry.json) includes exports, usage guidance, Storybook IDs and catalog links. Update the matching fixture in `scripts/prepare-stories.mjs` when adding a component. Planner and the playground share selection rules from `src/lib/component-policy.ts`.

**Storybook and MCP** run locally with `npm run storybook`. Open [Storybook](http://127.0.0.1:6016/) or add `http://127.0.0.1:6016/mcp` as a streamable HTTP server in your coding assistant. Ask it to find ComboboxField, check the props and show the example for a searchable team picker. Run `npm run test:mcp` in a second terminal to check discovery, documentation and source examples. The static Storybook build contains documentation only.

**Regression checks** use Windows Chrome for the saved desktop and phone images. Run `npm run test:stories` to build the package, type-check the stories and exported examples, and run the interaction and accessibility tests. Run `npm run test:ui` with port 3162 free or this repository’s dev server running there. AI calls in browser tests are intercepted. Review diffs in `test-results` before updating any intended changes with `npm run test:ui -- --update-snapshots`. Run `npm run build-storybook` to check static docs. The GitHub workflow runs on pull requests and manual dispatch.

## Product Planner

Planner can ask one clarifying question, offer a short answer, outline technical checks or produce an editable plan. A process trial has no screens. An existing-product change and a new product can include interactive screens. Use **Add more detail → What would help most?** to change the approach. Choose **I’m not sure** for a first step that works without more context.

The browser and server check for common sensitive patterns and some clear routing cases. These checks can miss information or flag safe examples. Review and anonymize all text before submitting it. The API sends remaining requests as structured data and restricts output to the appropriate response formats. An AI follow-up uses a separate request. Local stops and the built-in guide use no generation allowance.

In the sample, switch between refund tracking, laptop requests and studio booking. **Experience** compares the current and proposed steps, including who takes over. **Wireframes** runs the task with design system components. Try an unavailable choice, change an approval, or simulate a failed action and retry. These interactions use temporary, in-memory examples and never place orders or contact external systems.

The response describes screens with a fixed set of block types, input controls and example records. The reader chooses the React components and handles navigation locally. JSON keeps the editable example definitions. Inputs typed into the running simulation stay out of the saved plan and exports. Older plans still open and can be enhanced with **Edit screen**.

[Open Planner](http://127.0.0.1:3000/planner) to talk through a problem, type a question, paste a support conversation or attach documents. The overview shows the recommendation, first priorities and a next step. Switch tabs to review scope, the user journey, screens or a process trial, and delivery checks. Context is optional. The [sample](http://127.0.0.1:3000/planner#sample-brief) compares a refund tracker with a receipt trial. The sample and built-in suggestions work without an API key. The built-in guide covers four common workflows and a small set of questions. For unfamiliar problems it offers a discovery exercise or an editable starting point.

Voice input uses the browser’s speech service when available. Large pastes appear as editable notes. The browser extracts text from searchable PDFs, DOCX, XLSX, PPTX, plain text, Markdown, CSV, JSON, VTT and SRT files. Review the text before submitting. The reader accepts files up to 20 MiB each and skips images. Keep copies of the originals. Plan exports contain the resulting plan, not a copy of the attachments.

There is no character limit in the composer. The total JSON payload for one AI request is limited to 256 KiB. Larger requests stay in the editor for review. AI drafts use one structured request through `/api/generate-ux`. The existing service settings, verification and usage limits still apply. Changing priorities, editing wireframes, saving a version and exporting PDF, Markdown or JSON all run in the browser. Saved versions live in that browser profile on the current origin. Use **My plans** to reopen a version or import an exported Planner JSON file.

## Drift

Drift opens at sea. Follow the dolphins, watch the kraken pull a ghost ship under, then sail straight to the pier. The crossing takes about 34 seconds. Choose **Skip to island** at any point to start the interactive design tour. Follow Akhil along the paths to the departures board, cottage and lighthouse. Try two design decisions from United Airlines and Axiom CI, then try a sample from Product Planner. The return walk leads to sunset and the aurora at the pier. Select **Sunset & stargazing** at the pier to stay under the stars as long as you like. Both design questions wait for you. Pick an option to compare it with Akhil’s decision, then choose **Continue**, or **Skip** a question. After stargazing, the island stays lit at night. While exploring, use **Day** or **Night** beside the sound control to change the light without leaving the trail. Your choice carries over to the cottage and sea. Music starts on entry or after the first interaction if the browser blocks autoplay. Use the speaker button to mute. Reduced motion starts the tour paused and skips camera moves.

Choose **Explore** at any time or **Keep exploring** at the end to walk around the island. Use WASD, arrow keys, the touch pad, or click the ground. Pick a landmark or use **Places** to follow the paths. Moving manually cancels the guided walk. Press E or use the nearby action to visit a stop.

Choose **Set sail** after the tour or at the pier. **Auto sail** takes about 48 seconds. It follows a pod of dolphins, passes a ghost ship as the kraken attacks and returns to the pier. **Sail yourself** lets you steer with WASD, arrow keys or the touch pad. Tap water to plot a course or choose either encounter. You can take the helm during Auto sail, resume the route or select **Return to pier** at any time. Press Escape to return and again to dock immediately.

### Working on the island

- [Arrival](src/components/island/arrival/Arrival.tsx) connects the tour to the interface. [Decision](src/components/island/arrival/Decision.tsx) pairs the two alternatives with case study links.
- [Scene](src/lib/island/arrival/scene.ts) coordinates the canvas, camera, sound and character. [Journey](src/lib/island/arrival/journey.ts) controls timing, choices and replay.
- [Walk](src/lib/island/arrival/walk.ts) defines landmarks, trails and collision boundaries in the coordinates of the [island illustration](public/island/arrival/haven.webp).
- [Voyage](src/lib/island/arrival/voyage.ts) handles steering, encounters, obstacle avoidance and docking. [Sailing](src/lib/island/arrival/sailing.ts) frames the voyage and [Marine](src/lib/island/arrival/marine.ts) animates the dolphins and kraken.

- [Path camera](src/lib/island/arrival/pathCamera.ts) follows the illustrated trails. [Nightfall](src/lib/island/arrival/nightfall.ts) draws the changing sky and its reflection.

## Checks

```sh
npm run test:drift
npm test
npm run lint
npm run build
```

The production build needs access to Google Fonts. For a manual check, follow the opening sail, try both options at each decision and choose **Continue**. After stargazing, check the telescope, day and night controls, and the return to the pier from Auto sail. Repeat in portrait and landscape, checking that the toolbar stays clear of both decision cards.
