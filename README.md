# Akhil Vanga’s portfolio

A Next.js portfolio with two product case studies, a React component library, Product Planner and Drift.

## Run locally

Use Node.js 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [the portfolio](http://127.0.0.1:3000) or [play Drift](http://127.0.0.1:3000/drift). The dev and build commands compile the design system workspace first. Drift runs without API keys. See `.env.example` for services used by Product Planner. Keep local credentials in `.env.local`.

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
