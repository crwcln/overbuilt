# Overbuilt

A simple workout app with a tough horned beetle named Torque. Pick a goal, show him what you've got in five moves, then follow a four-week path. He does every move with you.

## What's in it

- Eight tap-only questions that build a four-week plan
- A strength check where Torque keeps pace and talks you through the last few
- Streaks where rest days don't count against you, plus shields and a pause for when you're sick or hurt
- Points, prizes, weekly monsters and one-minute games
- Workout reminders as a calendar file
- An AI coach and an AI video check (see below)

## Run it

There is no build step and nothing to install.

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. To host it, upload these files to any static host.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page and styles |
| `app.js` | Screens, streaks, timers, coach and video check |
| `plan.js` | Builds the plan. Pure functions that also run in Node |
| `torque.js` | Draws and animates Torque from joints and keyframes |

## What needs a backend

The app was first built as a Claude artifact. On any other host:

- **AI coach and video check** show a "can't do that on this site yet" message. To turn them on, replace the `use('sample')` calls in `app.js` with calls to your own server. Keep the API key on the server, never in these files.
- **Progress** is saved only in the browser you use. Syncing between devices needs a database.

Everything else works as is.

## Safety

Overbuilt gives general fitness tips, not medical advice. The star ratings are its own scale, not a medical test.

## License

No license has been chosen for the code yet, so all rights are reserved. The fonts, Anybody and Instrument Sans, are under the SIL Open Font License. See `licenses/`.
