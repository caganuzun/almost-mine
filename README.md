# Almost Mine

Add the things you want, set your hourly pay, and watch the next one fill up while you work.
The photo starts black and white and turns to color from the bottom as money comes in.

Expo + React Native + TypeScript. iOS and Android first, English, US.
All data stays on the device for now (AsyncStorage). No server, no account.

![Home screen](docs/home-screen.png)

## Run

```bash
npm install
npm start          # scan the QR code with Expo Go
npm test           # unit tests for the money logic
npm run typecheck
```

## Layout

| Path | What |
| --- | --- |
| `src/lib/money.ts` | Pure math: cents, earnings per hour, filling items in order, hours left |
| `src/lib/reducer.ts` | All state changes: shifts, spends, list order, bought, settings |
| `src/lib/copy.ts` | Every friendly line the app says |
| `src/store/AppStore.tsx` | React context + on-device persistence |
| `src/app/` | Screens (Expo Router): home, add item, log spend, settings |
| `src/components/FillPhoto.tsx` | The black-and-white to color photo |
| `src/theme.ts` | "Widget grid" theme colors and fonts |

## Rules

- Money is integer cents everywhere.
- Default share for wants is 20% of pay.
- Money fills item #1 first; leftover flows to #2, and so on.
- Logging a spend honestly lowers progress (never below zero) with a kind line.
- Voice: optimistic, no "late", "wasted" or "over budget". `copy.test.ts` guards this.
