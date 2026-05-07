# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```sh
npm start              # Start Metro bundler
npm run android        # Build and run on Android emulator/device
npm run ios            # Build and run on iOS simulator/device
npm run lint           # Run ESLint
npm test               # Run all Jest tests
npm test -- App        # Run a single test file (e.g. __tests__/App.test.tsx)
```

iOS native setup (first clone or after native dependency changes):
```sh
bundle install         # Install CocoaPods itself (first time only)
bundle exec pod install # Install iOS native dependencies
```

## Architecture

This is a React Native 0.85.3 app (React 19, TypeScript) bootstrapped with `@react-native-community/cli`. **New architecture is enabled** (`newArchEnabled=true` in `android/gradle.properties`).

**Entry point flow:** `index.js` calls `enableScreens()` (react-native-screens), then registers `App` via `AppRegistry`. `App.tsx` wraps everything in `<SafeAreaProvider>` → `<AppNavigator>`.

**Navigation:** React Navigation v7 native stack (`src/navigation/AppNavigator.tsx`). Three screens: `Home`, `CreateGame`, `Game`. Navigation types are in `src/navigation/types.ts`.

**Data model** (`src/types/index.ts`):
- `Game` → has `players[]`, `rounds[]`, and `currentRound` (integer counter)
- `Round` → has `roundNumber` and `scores: Record<playerId, number>`
- Total score per player = sum of `round.scores[playerId]` across all rounds

**Storage:** AsyncStorage via `src/storage/gameStorage.ts` — key `@cardscorer_games`, stores the full `Game[]` array as JSON. Helper `getTotalScore(game, playerId)` computes running totals.

**Key screens:**
- `HomeScreen` — lists saved games with leader/score summary; delete via `Alert.alert` confirmation
- `CreateGameScreen` — game name + player count stepper (2–8) + player name inputs; `navigation.replace('Game', ...)` after creation so back button returns to Home
- `GameScreen` — 2-column player grid, tap player → `ScoreInputModal`, "NEXT ROUND" button increments `currentRound`, collapsible round history

**Voice input** (`src/hooks/useVoiceInput.ts`): Uses `@react-native-voice/voice` loaded via `require()` in a try-catch so the app gracefully degrades if the module is incompatible with new architecture. Number parsing from speech text is in `src/utils/parseScore.ts`.

**Tests:** `__tests__/` uses `react-test-renderer` with `@react-native/jest-preset`.

**Linting/formatting:** ESLint extends `@react-native`. Prettier in `.prettierrc.js`. TypeScript config extends `@react-native/typescript-config`.
