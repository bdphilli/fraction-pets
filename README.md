# Fraction Pets 🐾

A gamified fraction-learning app for a 10 to 11 year old. Solve fraction puzzles to earn paws, care for pet dogs and cats, level them up, and rescue new pets.

Version 1 is a static web app for testing and checking requirements. It will later be wrapped for iPhone and Android with Capacitor.

## What's inside

**Building Blocks** (fundamentals): What is a Fraction?, Times Tables, Factors & GCF, Multiples & LCM, Equal Fractions, Simplify, Compare & Order, Mixed Numbers.

**Fraction Math**: Adding, Subtracting, Multiplying and Dividing Fractions.

- Every skill opens with a short picture lesson, then 8-question practice rounds.
- Questions mix **drag to shade** pie and bar models, **drag to order** tiles, **multiple choice**, and **typed answers** on a big on-screen number pad (with a whole-number box for mixed numbers).
- A wrong answer gets a hint and a second try. A second miss shows worked steps.
- Difficulty steps up per skill as accuracy rises (Easy, Medium, Hard). Skills unlock in order once the previous one earns a star.
- Common mistakes are detected (for example "added the denominators" or "forgot to flip") and shown in the grown-up view.
- **Pets**: pick a starter dog or cat. Feeding, baths and play cost paws. Right answers give the buddy pet XP; levels unlock accessories (collar, bow, bandana, star tag, cape, crown, sparkles). The Rescue Center has 11 more dogs and cats to adopt.
- **Bonus Round**: optional 60-second timed round. Normal practice has no timers.
- **Read aloud** toggle (Web Speech) and sound effects toggle in the top bar.
- **Grown-ups** view (press and hold for 3 seconds): totals, weak spots, common mistakes, per-skill mastery, recent sessions, settings, unlock-all, export, and reset.
- Progress is saved in the browser's localStorage only.

## Run locally

```sh
npm start            # serves www/ at http://localhost:8080
npm test             # fuzz-tests every question generator (72,000 questions)
npm run test:e2e     # Playwright tablet walkthrough (needs the server running and Playwright installed)
```

There's no build step. `www/` is the whole app: plain HTML, CSS and JavaScript modules.

## Mobile later (Capacitor)

`capacitor.config.json` already points `webDir` at `www/`.

```sh
npm i @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap add ios && npx cap add android
npx cap sync
```

The app loads the Baloo 2 font from Google Fonts and falls back to a system font when offline. You can bundle the font file before shipping the mobile app.

## Code map

- `www/js/fractions.js`: exact fraction math, GCF/LCM, display helpers
- `www/js/skills.js`: skills, mini-lessons, question generators, answer checks, mistake detection
- `www/js/visuals.js`: pie and bar SVG models, plus the drag-to-shade model
- `www/js/pets.js`: pet catalog, original SVG pet art, levels, care, rescue costs
- `www/js/main.js`: screens and game flow
- `www/js/storage.js`, `www/js/audio.js`: saving, sound effects, narration

## Test link

To try it locally, run `npm start` and open http://localhost:8080/. GitHub Pages is set up in `.github/workflows/pages.yml`: once the repo is public, turn it on under Settings → Pages → Source: GitHub Actions.
