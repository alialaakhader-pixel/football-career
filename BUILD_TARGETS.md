# Football Career — packaging targets

The production website remains a static HTML game and can be hosted on Vercel. The PWA manifest and service worker add installability and offline caching of the game shell.

## Windows desktop

`npm install` then `npm run dist:win`. The installer is written to `release/`.

## Android

Install Android Studio + Android SDK, then run:

```bash
npm install
npx cap add android
npm run android:sync
npx cap open android
```

Build a signed release APK/AAB from Android Studio. Do not distribute a debug APK as a store release.

## Current gameplay scope

The existing game is a 2D canvas football career simulation with a real-time match mode. This packaging foundation does not convert it into a 3D Unity/Unreal game. 3D player models, stadium assets, motion-captured animations, advanced AI, online multiplayer and cross-device cloud career sync remain separate production milestones.
