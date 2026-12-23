# OpenBot-Android

OpenBot-Android. OpenBot for Android phones. Just the Android app and no desktop version.

This repo is the OpenBot mobile app (`apps/mobile`, an Expo app) from [nightly-labs/openbot](https://github.com/nightly-labs/openbot), with only the seven shared packages it uses and the scripts that build it. The desktop app lives in [OpenBot-Desktop](https://github.com/walladanger/OpenBot-Desktop).

## Branches

- `main`: upstream's mobile app and what it needs. Changes only through upstream-sync pull requests.
- `feat/walladanger-production-edit`: your own edits, with `main` merged in.

## Keeping up with upstream

See [FORK.md](FORK.md). In short: run the **upstream-sync** workflow from the Actions tab, or `.\Update-Forks.ps1 -Repo OpenBotAndroid` on your PC. Either one opens a pull request into `main`.

## Running it

```
bun install
bun run mobile:typecheck
bun run mobile:android
```

`mobile:android` needs the Android SDK and a phone or emulator. The app itself is in `apps/mobile`; its own notes are in `apps/mobile/README.md` and `apps/mobile/AGENTS.md`.

## Licence

OpenBot is under the PolyForm Noncommercial License 1.0.0 (see `LICENSE` and `NOTICE`). That licence covers this repo too, so it can't be used commercially.
