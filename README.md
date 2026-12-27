# Overbuilt

A simple workout app with a tough horned beetle named Torque. Pick a goal, show him what you've got in five moves, then follow a four-week path. He does every move with you.

## What's in it

- A few tap-only questions that build a four-week plan, with extra work for the body parts you pick
- A strength check where Torque keeps pace and talks you through the last few
- A page that shows what to expect and when, based on your own numbers
- A video check that counts your moves and tells you what to fix. It runs on your phone and the video never leaves it
- Workout limits, a "how does your body feel?" check, and lighter sessions when you need them
- Streaks where rest days don't count against you, plus shields and a pause for when you're sick or hurt
- Points, prizes, weekly monsters and one-minute games
- A picture of today's workout to share
- Workout reminders as a calendar file
- An AI coach (needs a key)
- Accounts, so progress follows you between phones (needs Firebase)
- Installs on a phone like an app and opens without internet

## Put it on EdgeOne Makers

1. In the [EdgeOne Makers console](https://console.tencentcloud.com/edgeone/makers), import this repo from GitHub. Leave the build command and output folder empty.
2. Deploy. Everything except the coach and accounts works now.

### Turn on the coach

1. Go to **Models > API Key** and make a key.
2. In the project's environment variables, add `AI_GATEWAY_API_KEY` with that key.
3. Deploy again.

| Variable | Needed? | What it does |
| --- | --- | --- |
| `AI_GATEWAY_API_KEY` | For the coach | Your Makers Models key |
| `AI_GATEWAY_BASE_URL` | No | Defaults to `https://ai-gateway.edgeone.link/v1`. Any OpenAI-compatible address works |
| `AI_GATEWAY_MODEL` | No | Model for the coach |

Never put a key in these files.

### Turn on accounts

Follow [SECURITY.md](SECURITY.md). It takes about ten minutes. Do every step: the rules in step 3 are what keep people's data private.

## Run it on your computer

```sh
npm install
npm install -g @edgeone/makers
makers login
makers dev
```

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page and styles |
| `app.js` | Screens, streaks, timers, coach and share picture |
| `plan.js` | Builds the plan and keeps it inside the limits. Pure functions that also run in Node |
| `torque.js` | Draws and animates Torque from joints and keyframes |
| `track.js`, `model/` | The video check |
| `account.js`, `config.js`, `vendor/firebase.js` | Accounts and syncing |
| `firestore.rules` | Who can read and write what |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installing it and opening it offline |
| `cloud-functions/api/coach.js`, `lib/ai.js` | Server side of the coach |
| `edgeone.json` | Security headers |

The coach's rules are in both `app.js` (for the Claude version) and `coach.js`. Change them in both. When you change files, change the name in the first line of `sw.js` too, so old saved copies are cleared.

## Good to know

- **Workout limits** are Overbuilt's own careful numbers, not a medical rule. `limit()` in `plan.js` holds them.
- **What to expect** is a guess from studies of adults, not a promise. The sources are in `app.js`.
- **Privacy:** coach questions are sent with the person's answers and test scores to the AI model you choose. Videos are never sent.
- **Spam:** each person gets about 40 coach messages every 10 minutes. The count is kept per running copy of the server, so it slows abuse but won't stop a determined person. Set a spending limit on any paid AI key.

## Safety

Overbuilt gives general fitness tips, not medical advice. The star ratings are its own scale, not a medical test.

## License

No license has been chosen for the code yet, so all rights are reserved. Other people's work in here keeps its own license, in `licenses/`: the fonts Anybody and Instrument Sans (SIL Open Font License), and TensorFlow.js, the MoveNet model and the Firebase SDK (Apache License 2.0).
