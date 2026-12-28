# Oracle Globe

A web app that turns astrology and other symbolic traditions into a short daily reflection: read today's note, do one small action, check in that evening.

It is for entertainment and personal reflection only. It does not predict events, and it is not medical, financial or legal advice.

## Features

- **Daily reading** in plain language, with one suggested action and an evening check-in
- **Birth details** with optional time and a searchable list of about 34,000 cities
- **Six traditions** compared side by side: Western, Vedic sidereal, Chinese, Numerology, Mayan and Celtic
- **3D globe and 2D chart** of the planets and signs
- **Kundli** in North and South Indian styles, with the rising sign, nine grahas, houses and birth stars
- **Dasha timeline** of the nine Vimshottari life periods and their sub-periods
- **House wheel** with sign and planet explanations and their sources
- **Accounts** with email or Google sign-in, a private journal and account deletion
- **Guest mode** that keeps everything in the browser

## Tech

React, TypeScript and Vite, with three.js for the globe, astronomy-engine for planet positions, and Firebase for sign-in and storage.

## Run it locally

You need Node 22.18 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

| Command | What it does |
|---|---|
| `npm test` | Run the tests |
| `npm run typecheck` | Check types |
| `npm run build` | Build into `dist/` |
| `npm run export:review` | Write the reading text to a spreadsheet for review |
| `npm run check:release` | Check the legal pages are filled in |

## Firebase setup

To use your own Firebase project:

1. Replace the web config in `src/engine/firebase.ts`, and the project name in `.firebaserc`.
2. In the Firebase console, turn on the Email/Password and Google sign-in methods.
3. Create a Firestore database and publish the rules in `firestore.rules`. If the project already holds other data, add only the `oracleGlobeUsers` block to its existing rules.

The Firebase web config is meant to be public. The database rules are what protect user data.

## Publishing

Fill in the contact email in `public/privacy.html` and `public/terms.html`, then:

```bash
firebase deploy --only hosting
```

The deploy runs the release check, tests and build first.

## Project layout

| Path | Contents |
|---|---|
| `src/components` | Screens and interface parts |
| `src/engine` | Calculations, accounts and daily guidance, with tests |
| `src/data` | Traditions, house notes, research notes and cities |
| `scripts` | City list builder, review export and release check |

## Status

Early version, not yet published. The daily reading text and house notes are drafts awaiting review by an astrologer.

## Data and credits

- City data from [GeoNames](https://www.geonames.org), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), shortened for this app
- House notes draw on *Brihat Jataka*, translated by N. Chidambaram Iyer (1885), public domain
- Research summaries from [The Big Astrology Book of Research](https://github.com/renayo/big_astrology_book) by Renay Oshop (CC0)

Designed and developed by Amit Raj Saraswat.
