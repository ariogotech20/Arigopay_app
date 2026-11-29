# Arigo Pay mobile app: handover notes

React Native with Expo SDK 57. One code base builds Android and iOS.

## 1. Run it on a computer
```
npm install
npx expo start
```

## 2. Point the app to your server
Open `config.js` and change `API_BASE` to your own domain, for example
`https://app.arigopay.com/api/v1` (keep the same ending as the current value).

## 3. Your own Expo account (builds and updates)
The app is currently built and updated from Tobweb's Expo account. To run it from your own:
1. Create an account at expo.dev (use a company email).
2. In the project folder:
   ```
   npm install -g eas-cli
   eas login
   eas init
   ```
   `eas init` links the app to your account (it updates app.json).
3. Build:
   ```
   eas build --platform android --profile production
   eas build --platform ios --profile production
   ```
4. Over the air updates:
   ```
   eas update --channel production --message "your note"
   ```
Phones get updates only from the account that built the version they installed.
So after you build from your account, users must install that new build once.

## 4. Things you set up on your side
- Push notifications: your own Firebase project (google-services.json is not in this repo)
- Android signing key: created and kept by EAS on your account at your first build
- Apple: your Apple Developer account (bundle id com.arigopay.app)
- Google Play: your Play Console account (package com.arigopay.app)

## 5. Never commit
Keystores, .p8 / .p12 files, Firebase admin files, credentials.json, .env. The .gitignore blocks these.
