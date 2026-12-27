# Accounts: setup and safety

## Setup

1. In the [Firebase console](https://console.firebase.google.com), make a project. Add a **Web app** and copy its settings into `config.js` (`apiKey`, `authDomain`, `projectId`, `appId`). These are meant to be public.
2. **Authentication > Sign-in method**: turn on **Email/Password** only. Then in **Authentication > Settings**:
   - **Authorized domains**: add your site's domain and remove ones you don't use.
   - **User actions**: keep **Email enumeration protection** on.
   - **Password policy**: require at least 10 characters.
3. **Firestore Database**: create it in **production mode**. Open the **Rules** tab, replace everything with `firestore.rules` from this repo, and press **Publish**. Without this step, saving won't work. Never use "test mode": it lets anyone read everything.
4. In the [Google Cloud console](https://console.cloud.google.com/apis/credentials), open the browser key. Under **Application restrictions > Websites**, add `https://your-site.com/*` and `https://your-project-id.firebaseapp.com/*`. The second one keeps the email links working. Under **API restrictions**, allow only Identity Toolkit, Token Service and Cloud Firestore.
5. Commit `config.js` and deploy.
6. Check it: make two accounts in two browsers. In the Rules tab, use the **Rules Playground** to try reading `/users/someone-else` while signed in. It must say denied.

## What protects people

| Risk | What stops it |
| --- | --- |
| Reading other people's data | `firestore.rules` lets each person open one document, their own. Everything else is closed |
| Stolen password list | Firebase stores and scrambles passwords. This app never keeps them |
| Finding out who has an account | Wrong email and wrong password give the same message |
| Secret keys in the page | The AI key is only on the server. `config.js` has public settings only |
| Someone running up the AI bill | With accounts on, the server checks a signed Google token and a confirmed email on every coach message, then limits each person |
| Code hidden in saved data | Everything loaded goes through a strict check in `clean()`. The security headers also block outside scripts |
| Two people sharing a phone | Signing out clears the phone, and saved progress is tagged with its owner |
| Other sites framing or calling this one | `frame-ancestors 'none'`, and the server refuses cross-site requests |

## What this doesn't cover

- No security is perfect. Get someone who knows Firebase to look it over before a lot of people use it.
- There is no two-step sign-in.
- The spam limit is light. Set budget alerts in Firebase and your AI account.
- If you collect accounts from the public, you need a privacy policy. Accounts ask people to confirm they're 13 or older, but that is only a checkbox. Rules about children's data vary by country, so check yours.

Found a problem? Use **Security > Report a vulnerability** on GitHub instead of a public issue.
