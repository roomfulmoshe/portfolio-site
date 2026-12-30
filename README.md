# Moshe Shtaygrud · Portfolio

[moshe-shtaygrud.com](https://moshe-shtaygrud.com/) · [Public résumé](https://moshe-shtaygrud.com/Moshe_Shtaygrud_resume.pdf)

A portfolio you can explore with a mouse, a touchscreen, or a shell prompt. It opens as a macOS-inspired desktop on larger screens and an iPhone-inspired launcher on smaller ones. The same React components power both layouts.

![Terminal and a chess match open on the desktop](docs/desktop.webp)

## Try it locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. To try the phone layout on a computer, use **View → Preview iPhone** or append `?mode=iphone` to the home URL. Select **Desktop** at the top of the phone to switch back.

- On desktop, type `projects` to read the portfolio inside Terminal. Type `open projects` to open its window. Use `open resume.pdf` to go straight to Preview.
- Press ⌘ K or Ctrl K to find an app. On a phone, use Search on the home screen or the switcher at the top right of an app.
- Drag a title bar to move a window, drag any edge or corner to resize, or double-click the title bar to zoom. Red closes, yellow minimizes and green zooms. A dot under a dock icon indicates a running app.
- On the phone, Email opens a draft with a copyable address. Choose Gmail, Outlook or the device’s mail app to review and send the draft. The copy option works without a default mail app. Tap Home to leave any app. Returning to a paused arcade game requires an explicit Resume.

<p align="center">
  <img src="docs/phone.webp" alt="Phone home screen with a profile, apps and dock" width="32%">
  &nbsp;&nbsp;
  <img src="docs/chess.webp" alt="Chess on a phone with a Home control above the board and move controls below" width="32%">
</p>

## Terminal

The [shell](src/apps/terminal/shell.ts) runs in the browser. Portfolio commands read the same content as the apps. Use Tab to complete names and paths, ↑ and ↓ to recall commands, Ctrl R to search history, Ctrl C to cancel, and Ctrl L to clear the screen. The virtual `~/notes` folder and history live only for the current Terminal session. Commands have no access to the host filesystem.

```sh
help
neofetch
tree
projects inkwell
cd projects
cat inkwell.md | grep -i gravity
echo "Try Stockfish" > ~/notes/todo.txt
cat ~/notes/todo.txt
theme violet
matrix
```

Press Escape to leave the animation. Try `play chess` or `open games` to visit the arcade.

## Arcade

| Game         | Controls and rules                                                                                                                                                                 |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chess        | Tap, drag, or move with arrow keys and Enter. Pass and play, choose a target Elo or select maximum strength. Choose a clock, flip the board or change the board theme.             |
| Vector Storm | WASD or arrows to move. Hold the mouse to aim and fire, or hold Space for auto-aim. Drag on touchscreens. Choose upgrades between waves. A boss arrives every fourth wave.         |
| Neon Cycles  | Cut off an opponent without hitting a trail or wall. Play a best-of-three match against the computer or use WASD and arrows for two local players. A simultaneous crash is a draw. |
| Blackjack    | Practice with play chips. Hit, stand, split or double. The dealer hits soft 17. The lightbulb shows basic-strategy suggestions.                                                    |
| 2048         | Swipe, drag or use the arrow keys. Daily boards use a shared UTC date seed and a separate save from Classic.                                                                       |

## Architecture

- **[Routes](src/app/routes.ts)** supply React Router, app labels and the static page build. A URL identifies the focused app. The window stack, position, size and zoom are local UI state. Dragging a window never adds history entries.
- **[Shell](src/shell/Shell.tsx)** keeps one mounted instance per open app. Compact mode changes presentation without a width-based page redirect. Games receive an activity signal when the focused window, search overlay or tab visibility changes.
- **[Portfolio content](src/content/portfolio.ts)** is shared by the Terminal, phone widget, portfolio views and static HTML.
- **[Preview](src/apps/Preview.tsx)** lazily loads PDF.js to display the original résumé with text selection, fit-to-width, zoom and download controls.
- **[Games](src/games)** load through separate dynamic imports. Each game has a rules module and tests. Chess uses chess.js to resolve moves and a dedicated worker to search computer replies. Vector Storm advances its simulation in fixed steps. Neon Cycles evaluates both players against the same grid before applying a move.
- Chess, Blackjack and 2048 save locally. Arcade runs remain in memory while open. Closing or reloading the page ends a real-time match. Browser storage also holds preferences and high scores.
- The wallpaper, vector chess pieces, icons and fonts are served locally. The space wallpaper has a [generation note](docs/wallpaper.md). Icons come from Lucide. Inter and IBM Plex Mono are packaged with Fontsource. The build collects dependency licenses in `dist/third-party-notices.txt`.

### Chess engine

[Stockfish 19 Lite](https://github.com/nmrugg/stockfish.js/tree/v19.0.2) runs locally. Starting a computer match or enabling **Eval** loads the single-threaded WebAssembly engine (about 1.8 MB). The build packages the original worker and matching binary with the GPLv3 license and source link in `dist/third-party-notices.txt`.

Toggle **Eval** beside the board controls in either mode. Positive scores favor White, negative scores favor Black, and M3 means forced mate in three moves for the side shown. The bar follows the board when flipped. A separate worker analyzes each position for 250 ms, independently of the opponent’s Elo. The bar starts off and remembers your choice on this device.

Choose **New game → Two players** for a local match or **Computer** to use the Elo slider. It covers 1320 to 3190. The presets are Low (1320), Medium (1800), Extra high (2800) and Max (no strength limit). Elo is approximate and depends on the device and time per move.

## Checks

```sh
npx playwright install chromium webkit
npm run check
```

| Command            | What it runs                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------- |
| `npm test`         | Vitest rules and geometry tests                                                             |
| `npm run build`    | Strict TypeScript, Vite and static entry generation                                         |
| `npm run test:e2e` | Playwright on the latest build with Chromium and WebKit, including axe accessibility checks |
| `npm run preview`  | Preview the compiled site locally                                                           |

Playwright starts a loopback-only [static server](scripts/serve.ts) that returns a real 404 for missing paths. Tests cover direct requests, legacy bookmarks, window controls, keyboard access, rotation, touch, hybrid input and game state.

## Hosting

[The static build](scripts/pages.ts) emits an entry file for each route, canonical metadata, a sitemap, a 404 page and redirects for legacy HTML bookmarks. The production origin is `https://moshe-shtaygrud.com`. The public PDF keeps its existing URL.

GitHub Pages serves the compiled `dist/` directory at the domain root. Before merging a migration from branch-based publishing, select **GitHub Actions** under **Settings → Pages → Source** and confirm the custom domain is still `moshe-shtaygrud.com`. The Pages setting controls the custom domain for workflow deployments. The build also preserves `CNAME`.

Pull requests and pushes to `main` run checks. To publish a tested revision, manually run **Portfolio checks and Pages** from `main`. The [workflow](.github/workflows/pages.yml) validates the configured domain and publishing source before deployment.
