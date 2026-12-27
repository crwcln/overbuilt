# Overbuilt

A simple workout app with a tough horned beetle named Torque. Pick a goal, show him what you've got in five moves, then follow a four-week path. He does every move with you.

## What's in it

- Eight tap-only questions that build a four-week plan
- A strength check where Torque keeps pace and talks you through the last few
- Streaks where rest days don't count against you, plus shields and a pause for when you're sick or hurt
- Points, prizes, weekly monsters and one-minute games
- Workout reminders as a calendar file
- An AI coach and an AI video check (see below)

## Put it on EdgeOne Makers

1. In the [EdgeOne Makers console](https://console.tencentcloud.com/edgeone/makers), import this repo from GitHub. Leave the build command and output folder empty.
2. Go to **Models > API Key** and make a key.
3. In the project's environment variables, add `AI_GATEWAY_API_KEY` with that key.
4. Deploy again so the key takes effect.

The app works without a key. Only the coach and video check need one.

| Variable | Needed? | What it does |
| --- | --- | --- |
| `AI_GATEWAY_API_KEY` | For the AI parts | Your Makers Models key |
| `AI_GATEWAY_BASE_URL` | No | Defaults to `https://ai-gateway.edgeone.link/v1`. Any OpenAI-compatible address works |
| `AI_GATEWAY_MODEL` | No | Model for the coach |
| `AI_VISION_MODEL` | No | Model for the video check. It must be able to read images. Defaults to `@makers/kimi-k2.6` |

Never put a key in these files.

## Run it on your computer

```sh
npm install -g @edgeone/makers
makers login
makers dev
```

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page and styles |
| `app.js` | Screens, streaks, timers, coach and video check |
| `plan.js` | Builds the plan. Pure functions that also run in Node |
| `torque.js` | Draws and animates Torque from joints and keyframes |
| `cloud-functions/api/coach.js` | Server side of the coach, at `/api/coach` |
| `cloud-functions/api/form.js` | Server side of the video check, at `/api/form` |
| `lib/ai.js` | Talks to the AI and slows down spam |

The coach's rules are in both `app.js` (for the Claude version) and `coach.js`. Change them in both.

## Good to know

- **Progress** is saved only in the browser you use. Syncing between devices needs accounts and a database.
- **Privacy:** coach questions are sent with the person's answers and test scores to the AI model you choose. The video check sends one picture made of nine stills, never the video. This app doesn't save any of it on the server.
- **Spam:** each visitor gets about 40 coach messages and 10 video checks every 10 minutes. That slows abuse but won't stop a determined person. If you connect a paid AI key, set a spending limit with that company.

## Safety

Overbuilt gives general fitness tips, not medical advice. The star ratings are its own scale, not a medical test.

## License

No license has been chosen for the code yet, so all rights are reserved. The fonts, Anybody and Instrument Sans, are under the SIL Open Font License. See `licenses/`.
