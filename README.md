# ✨ Vibe Check — Profile Vibe Analyzer

A joke web app. Enter a handle, watch a 60-second "AI analysis", and get a gloriously lame compliment.
Handles are saved to Firebase Firestore.

## Files

| File | What it is |
|---|---|
| `index.html` | The page (3 screens: input → loader → result) |
| `style.css` | All styling |
| `app.js` | Logic: validation, 60s loader, results, Firebase save. **All jokes/messages are at the top — edit freely.** |
| `firebase-config.js` | **You paste your Firebase config here** |
| `firestore.rules` | Security rules to paste into Firebase |
| `CNAME` | **Your subdomain** for GitHub Pages (edit it) |
| `.nojekyll` | Tells GitHub Pages to serve files as-is |

## Test locally

```bash
cd vibe-check
python3 -m http.server 8000
# open http://localhost:8000        (normal, 60s loader)
# open http://localhost:8000/?fast  (6s loader, for testing)
```

(Opening `index.html` directly by double-click won't work, because ES modules need a server.)

## Deploy

See the step-by-step guide in the chat, or in short:

1. **Firebase:** create project → add Web app → copy config into `firebase-config.js` → create Firestore database → paste `firestore.rules` into Rules and Publish.
2. **GitHub:** create a public repo → push these files to `main` → Settings → Pages → Deploy from branch `main` / root.
3. **Hostinger DNS:** add a `CNAME` record: name `vibe` → `YOUR_GITHUB_USERNAME.github.io`.
4. **GitHub Pages:** Settings → Pages → Custom domain = `vibe.yourdomain.com` → wait for the DNS check → tick **Enforce HTTPS**.

## Viewing the saved handles

Firebase Console → Firestore Database → `vibe_checks` collection. Each doc has `handle` and `createdAt`.
