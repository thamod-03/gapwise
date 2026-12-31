# Gapwise

Offline-first exam planner PWA for university students. It will turn an exam timetable
into a daily study plan, using the gaps between exams, and replan when days are missed.

**Status:** early development. You can list modules, topics and exam dates, get a daily study plan and tick off sessions, back up your data and export a calendar, and it works offline. See the
[roadmap](docs/roadmap.md) for what comes next.

## Run it

Needs Node 22.12 or later (CI uses 24).

```sh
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

## Deploy

Every push to `main` that passes CI is deployed to GitHub Pages. Turn it on once under
**Settings > Pages > Source: GitHub Actions**. If the repository is not called `gapwise`,
change `base` in `vite.config.ts` and the address in `playwright.config.ts`.

## Contributing

Work happens on branches such as `feat/modules`, one feature per pull request, with
[Conventional Commits](https://www.conventionalcommits.org) such as `feat: add modules`.

## Licence

[MIT](LICENSE)
