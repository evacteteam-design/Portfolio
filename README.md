# Akhil Vanga’s portfolio

A Next.js portfolio with two product case studies, a React component library, UX Architect and Drift.

## Run locally

Use Node.js 24 and npm. Run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open [the portfolio](http://127.0.0.1:3000) or [play Drift](http://127.0.0.1:3000/drift). The dev and build commands compile the design system workspace first. Drift runs without API keys. See `.env.example` for services used by UX Architect. Keep local credentials in `.env.local`.

## Drift

Drift opens at sea. Follow the dolphins, watch the kraken pull a ghost ship under, then sail straight to the pier. The crossing takes about 34 seconds. Choose **Skip to island** at any point to start the interactive design tour. Follow Akhil along the paths to the departures board, cottage and lighthouse. Try two design decisions from United Airlines and Axiom CI, then try a sample from UX Architect. The return walk leads to sunset and the aurora at the pier. Select **Sunset & stargazing** at the pier to stay under the stars as long as you like. Both design questions wait for you. Pick an option to compare it with Akhil’s decision, then choose **Continue**, or **Skip** a question. After stargazing, the island stays lit at night. While exploring, use **Day** or **Night** beside the sound control to change the light without leaving the trail. Your choice carries over to the cottage and sea. Music starts on entry or after the first interaction if the browser blocks autoplay. Use the speaker button to mute. Reduced motion starts the tour paused and skips camera moves.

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
