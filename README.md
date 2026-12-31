# Gapwise

[![CI](https://github.com/thamod-03/gapwise/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/thamod-03/gapwise/actions/workflows/ci.yml)

An exam planner for university students. Add your modules and exam dates, and Gapwise
uses the gaps between exams to work out what to study each day. Miss a session and it
moves to a later day.

**[Open the app](https://thamod-03.github.io/gapwise/)**. It is free, needs no account and
works offline on iPhone, Android and laptops.

<p>
  <img src="docs/images/today.png" width="200" alt="Today screen with a countdown to the next exam and coloured study sessions to tick off" />
  <img src="docs/images/plan.png" width="200" alt="Plan screen with the study sessions for each day" />
  <img src="docs/images/modules.png" width="200" alt="Modules screen with each module's confidence and topics left" />
  <img src="docs/images/today-dark.png" width="200" alt="Today screen in dark mode" />
</p>

## What it does

- **Plans every day** from your exam dates, confidence and free hours. Weaker modules get
  more time, and the day before an exam is only for that module.
- **Works before the timetable is final.** Mark dates as tentative, and the plan updates
  when they change.
- **Tracks progress** as you tick off sessions and topics.
- **Sends exams and study time to your calendar** as a file with alerts.
- **Keeps your data on your device.** Nothing is sent to a server. You can back up to a
  file and restore it on another device.

## Put it on your phone

- **iPhone:** open the app in Safari, tap Share, then Add to Home Screen.
- **Android:** open it in Chrome, tap the menu, then Add to Home screen or Install app.

## How it is built

React and TypeScript, built with Vite as a progressive web app. Data is stored in IndexedDB
through Dexie. Vitest and Playwright test it, and GitHub Actions deploys it to GitHub Pages.

- [Why a web app instead of a native one](docs/decisions/0001-pwa.md)
- [Planning rules and roadmap](docs/roadmap.md)
- [The planner itself](src/features/plan/planner.ts)

## Run it

Needs Node 22.12 or later (CI uses 24).

```sh
git clone https://github.com/thamod-03/gapwise.git
cd gapwise
npm install
npm run dev
```

Open the address it prints, ending in `/gapwise/`.

## Check it

| Command                | What it does                                    |
| ---------------------- | ----------------------------------------------- |
| `npm run format:check` | Prettier                                        |
| `npm run lint`         | ESLint                                          |
| `npm run typecheck`    | TypeScript                                      |
| `npm test`             | Unit and component tests                        |
| `npm run build`        | Production build, needed before the next one    |
| `npm run test:e2e`     | Phone and laptop browser tests, and offline use |

The browser tests need a one-time `npx playwright install --only-shell chromium webkit`.

## Deploy your own copy

Every push to `main` that passes CI is deployed to GitHub Pages. Turn it on once under
**Settings > Pages > Source: GitHub Actions**. If your repository is not called `gapwise`,
change `base` in `vite.config.ts` and the address in `playwright.config.ts`.

## Contributing

Bug reports and ideas are welcome as
[issues](https://github.com/thamod-03/gapwise/issues). Work happens on branches such as
`feat/modules`, one feature per pull request, with
[Conventional Commits](https://www.conventionalcommits.org) such as `feat: add modules`.

## Licence

[MIT](LICENSE)
