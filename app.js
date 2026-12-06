/* ══════════════════════════════════════════════════════════
   SETTINGS
   ══════════════════════════════════════════════════════════ */
   const FIREBASE_VERSION = "10.12.2";
   const COLLECTION = "vibe_checks";
   
   // Loader runs for 60 seconds. Add ?fast to the URL to test it in 6 seconds.
   const FAST = new URLSearchParams(location.search).has("fast");
   const TOTAL_MS = FAST ? 6000 : 60000;
   
   /* ══════════════════════════════════════════════════════════
      CONTENT (edit these to change the jokes)
      ══════════════════════════════════════════════════════════ */
   // [percent at which it shows, message]. {h} is replaced with the handle.
   const STATUS_MESSAGES = [
     [0, "Warming up the vibe engine…"],
     [5, "Locating {h} in the multiverse…"],
     [10, "Scrolling through your posts (slowly, respectfully)…"],
     [17, "Counting selfies… still counting…"],
     [24, "Analyzing your bio for main character energy…"],
     [31, "Measuring your caption-to-emoji ratio…"],
     [38, "Checking if you post food before eating it…"],
     [44, "Hmm. Interesting. Very interesting…"],
     [50, "Halfway there. Your vibe is… loading."],
     [56, "Cross-referencing with 4.7 billion other vibes…"],
     [62, "Consulting the algorithm gods 🙏"],
     [68, "Detecting aesthetic consistency… 👀"],
     [74, "Okay, the AI just went quiet for a sec…"],
     [80, "Running the final vibe equation: (aura × drip) ÷ cringe"],
     [86, "The results are… wow. Okay."],
     [91, "Double-checking because nobody will believe this…"],
     [95, "Almost there. Don't refresh. Seriously."],
     [99, "Wait… this has never happened before… 😳"],
   ];
   
   // Little "scan log" lines that pop in under the loader.
   const CHECKS = [
     ["Aura level", "detected"],
     ["Mirror selfies", "found 3+"],
     ["Golden hour usage", "excessive"],
     ["Bio emojis", "✨🌙🦋"],
     ["Story frequency", "suspicious"],
     ["Caption puns", "questionable"],
     ["Highlight covers", "matching (?)"],
     ["Drip index", "84.2"],
     ["Close friends list", "classified"],
     ["Cringe tolerance", "within limits"],
     ["Rizz coefficient", "stable"],
     ["Main character energy", "112%"],
     ["Vibe integrity", "intact"],
   ];
   
   // The big reveal: [emoji, headline, sub-line]
   const RESULTS = [
     ["👍", "Your profile is good.", "That's it. That's the analysis."],
     ["🤩", "Your profile is amazing.", "60 seconds of science, and this is the truth."],
     ["👌", "Your profile is pretty nice.", "Our AI nodded slowly in approval."],
     ["😌", "Your profile exists, and that's beautiful.", "Not everyone can say that."],
     ["✨", "Your profile has good vibes.", "Scientifically speaking: vibes = good."],
     ["🏆", "Your profile is better than average.", "We calculated the average ourselves. Just now."],
     ["📸", "Your profile has photos in it. Nice.", "Some of them are even in focus."],
     ["🙂", "Your profile is fine. Like, genuinely fine.", "Fine is the new amazing."],
     ["💯", "Your profile is a solid 7/10.", "Maybe 7.2. We rounded down for humility."],
     ["🌟", "Your profile is certified vibe-approved.", "Certificate not included."],
     ["🫶", "Your profile is very okay.", "We mean that in the nicest way possible."],
     ["🔥", "Your profile is… good!", "Honestly we expected something crazier too."],
   ];
   
   /* ══════════════════════════════════════════════════════════
      FIREBASE (loaded lazily so the app still works if it fails)
      ══════════════════════════════════════════════════════════ */
   let firebasePromise = null;
   
   function isConfigured(cfg) {
     return cfg && typeof cfg.apiKey === "string" && !cfg.apiKey.startsWith("YOUR_");
   }
   
   function loadFirebase() {
     if (!firebasePromise) {
       firebasePromise = (async () => {
         // Loaded dynamically so a mistake in firebase-config.js can't break the whole app.
         let firebaseConfig;
         try {
           ({ firebaseConfig } = await import("./firebase-config.js"));
         } catch (err) {
           console.error(
             "[vibe-check] firebase-config.js has an error:", err.message,
             "\nIt must contain ONLY:  export const firebaseConfig = { apiKey: \"...\", ... };" +
             "\nDon't paste the 'import { initializeApp } ...' or 'const app = ...' lines from the Firebase console."
           );
           throw err;
         }
         if (!isConfigured(firebaseConfig)) {
           throw new Error("Firebase config not filled in (firebase-config.js), or 'export const firebaseConfig' is missing");
         }
         const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
         const [{ initializeApp }, fs] = await Promise.all([
           import(`${base}/firebase-app.js`),
           import(`${base}/firebase-firestore.js`),
         ]);
         const app = initializeApp(firebaseConfig);
         return { db: fs.getFirestore(app), ...fs };
       })();
     }
     return firebasePromise;
   }
   
   async function saveHandle(handle) {
     let fb;
     try {
       fb = await loadFirebase();
     } catch (err) {
       console.warn("[vibe-check] Could not save handle:", err.message || err);
       return;
     }
     const { db, collection, addDoc, serverTimestamp, doc, setDoc, increment } = fb;
   
     // Save the handle and bump the counter separately, so one failing never blocks the other.
     await Promise.all([
       addDoc(collection(db, COLLECTION), { handle, createdAt: serverTimestamp() })
         .then(() => console.info("[vibe-check] Saved handle:", handle))
         .catch((err) => console.warn("[vibe-check] Could not save handle:", err.message || err)),
       setDoc(doc(db, STATS_PATH, STATS_ID), { count: increment(1) }, { merge: true })
         .catch((err) => console.warn("[vibe-check] Could not update counter:", err.message || err)),
     ]);
   }
   
   /* ══════════════════════════════════════════════════════════
      LIVE COUNTER (bottom-right corner)
      Reads one document: stats/global → { count: <number> }
      ══════════════════════════════════════════════════════════ */
   const STATS_PATH = "stats";
   const STATS_ID = "global";
   let shownCount = null;
   
   function renderCount(n) {
     const num = document.getElementById("counter-num");
     num.textContent = n.toLocaleString();
     document.getElementById("counter-label").textContent = n === 1 ? "vibe check" : "vibe checks";
     document.getElementById("counter").hidden = false;
     shownCount = n;
   }
   
   async function startCounter() {
     try {
       const { db, doc, onSnapshot } = await loadFirebase();
       onSnapshot(
         doc(db, STATS_PATH, STATS_ID),
         (snap) => renderCount((snap.exists() && Number(snap.data().count)) || 0),
         (err) => console.warn("[vibe-check] Counter unavailable:", err.message || err)
       );
     } catch (_) {
       /* Firebase not set up → counter stays hidden */
     }
   }
   
   // Start loading Firebase in the background right away, and show the live counter.
   startCounter();
   
   /* ══════════════════════════════════════════════════════════
      HELPERS
      ══════════════════════════════════════════════════════════ */
   const $ = (id) => document.getElementById(id);
   const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
   const RING_LEN = 2 * Math.PI * 52;
   
   function showScreen(name) {
     document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
     $(`screen-${name}`).classList.add("active");
   }
   
   // Accepts "@name", "name", or a full profile URL. Returns a clean lowercase handle.
   function normalizeHandle(raw) {
     let h = raw.trim();
     h = h.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "");
     h = h.split(/[/?#\s]/)[0];
     h = h.replace(/^@+/, "");
     return h.toLowerCase();
   }
   
   /* ── Handle validation ─────────────────────────────────────
      Step 1: Instagram's own format rules.
      Step 2: a "nonsense filter" that catches keyboard mashes, spam
              and placeholders. Edit the lists below to tune it.
      ───────────────────────────────────────────────────────── */
   
   // Protected handles: nobody can vibe-check these. Write them without dots/underscores,
   // so "jesse_peachman", "jesse.peachman" and "jessepeachman" are all blocked.
   const PROTECTED_HANDLES = new Set(["jessepeachman"]);
   
   // Exact handles (ignoring trailing numbers/dots/underscores) that are obviously fake.
   const FAKE_HANDLES = new Set([
     "test", "testing", "tester", "asdf", "qwerty", "abc", "abcd", "abcde", "abcdef", "xyz",
     "aaa", "user", "username", "handle", "yourhandle", "your.handle", "yourname", "name",
     "myname", "instagram", "insta", "ig", "admin", "null", "undefined", "fake", "random",
     "idk", "nothing", "none", "no", "nope", "yes", "lol", "lmao", "hi", "hello", "hey",
     "bro", "bruh", "me", "you", "someone", "anonymous", "anon", "example", "sample", "demo",
   ]);
   
   // Blocked if the word appears ANYWHERE in the handle (only long/unambiguous words here).
   const BAD_ANYWHERE = [
     "fuck", "bitch", "chutiya", "chutia", "bhenchod", "behenchod", "madarchod",
     "bhosdi", "bsdk", "lavde", "lawde", "porn", "nigg",
   ];
   // Blocked only as a whole word part (split by . _ and numbers), so names like
   // "kshitij" or "classy" are NOT blocked.
   const BAD_WORDS = new Set([
     "shit", "ass", "dick", "cock", "pussy", "cunt", "slut", "whore", "sex", "nude", "nudes",
     "gandu", "lund", "randi", "chut", "harami", "kutta", "kamina", "saala",
   ]);
   
   // Keyboard mashes like "asdf", "qwert", "zxcv". Kept to sequences that don't
   // appear in normal words ("erty" is skipped because of "liberty", "property").
   const KEYBOARD_MASHES = [
     "qwer", "asdf", "sdfg", "dfgh", "fghj", "ghjk", "hjkl", "zxcv", "xcvb", "cvbn", "vbnm",
     "qwert", "poiu", "lkjh", "mnbv", "uiop", "jklj", "fjfj", "hjhj", "dsds",
   ];
   
   function validateHandle(h) {
     // ---- Step 1: Instagram format rules ----
     if (!h) return "Bro, type a handle first 😅";
     if (h.length > 30) return "Handles max out at 30 characters.";
     if (!/^[a-z0-9._]+$/.test(h)) return "Only letters, numbers, periods and underscores.";
     if (h.startsWith(".") || h.endsWith(".") || h.includes("..")) return "That doesn't look like a real handle 🤔";
   
     // ---- Protected handles ----
     if (PROTECTED_HANDLES.has(h.replace(/[._]/g, ""))) {
       return "Access denied 🛡️ This profile is too powerful to be vibe-checked.";
     }
   
     // ---- Step 2: nonsense filter ----
     const letters = h.replace(/[^a-z]/g, "");
     const parts = h.split(/[._0-9]+/).filter(Boolean);
     const base = h.replace(/[._0-9]+$/, ""); // "test123" -> "test"
   
     if (h.length < 3) return "Too short to be real. Nice try 😏";
     if (letters.length < 2) return "A handle with no letters? Our AI is not buying it 🤨";
   
     if (BAD_ANYWHERE.some((w) => h.includes(w)) || parts.some((p) => BAD_WORDS.has(p))) {
       return "Keep it clean, legend 🧼 Enter your real handle.";
     }
   
     if (FAKE_HANDLES.has(h) || FAKE_HANDLES.has(base) || FAKE_HANDLES.has(letters)) {
       return "That's not your handle and we both know it 👀";
     }
   
     if (/(.)\1{3,}/.test(h)) return "Did your cat walk on the keyboard? 🐈";            // aaaa, 1111
     if (/(..)\1{3,}/.test(h)) return "That's a pattern, not a person 🔁";                // abababab
     if (KEYBOARD_MASHES.some((m) => letters.includes(m))) return "Keyboard smash detected ⌨️💥 Try your real handle.";
     if (/[bcdfghjklmnpqrstvwxz]{6,}/.test(letters)) return "Too many consonants. Even the AI can't pronounce that 😵";
     if (/^[0-9._]+$/.test(h.slice(0, 1)) && /[0-9]{6,}/.test(h)) return "That looks like a phone number, not a handle 📵";
     if (/[0-9]{9,}/.test(h)) return "That's a lot of numbers for a handle 🔢";
   
     // Low variety: e.g. "asasasdas", "jjkjkjkk"
     if (letters.length >= 6 && new Set(letters).size <= 2) return "That's not a handle, that's a sound effect 🔊";
   
     return "";
   }
   
   // Progress curve: moves steadily, slows down, then hangs on 99% for the drama.
   function targetPercent(t) {
     if (t >= 1) return 100;
     if (t < 0.86) {
       const x = t / 0.86;
       return 96 * (0.55 * x + 0.45 * (1 - (1 - x) * (1 - x)));
     }
     if (t < 0.93) return 96 + 3 * ((t - 0.86) / 0.07);
     return 99;
   }
   
   // Moments where the loader "freezes" for suspense, then catches up.
   const FREEZES = [
     [0.36, 0.41],
     [0.64, 0.69],
   ];
   const isFrozen = (t) => FREEZES.some(([a, b]) => t >= a && t < b);
   
   /* ══════════════════════════════════════════════════════════
      LOADER
      ══════════════════════════════════════════════════════════ */
   let running = false;
   let lastResult = null;
   let currentHandle = "";
   
   function setProgress(p) {
     $("pct").textContent = p;
     $("bar-fill").style.width = `${p}%`;
     $("ring-fg").style.strokeDashoffset = RING_LEN * (1 - p / 100);
   }
   
   function setStatus(text) {
     const el = $("status");
     if (el.textContent === text) return;
     el.textContent = text;
     el.classList.remove("swap");
     void el.offsetWidth; // restart animation
     el.classList.add("swap");
   }
   
   function addCheck([label, value]) {
     const li = document.createElement("li");
     li.innerHTML = `<span></span><span class="ok"></span>`;
     li.children[0].textContent = `› ${label}`;
     li.children[1].textContent = `✓ ${value}`;
     $("checks").prepend(li);
   }
   
   function runLoader(handle) {
     return new Promise((resolve) => {
       const start = performance.now();
       let shown = 0;
       let msgIndex = -1;
       let checkIndex = 0;
       const checkEvery = 96 / CHECKS.length;
   
       setProgress(0);
       $("checks").innerHTML = "";
       document.querySelector(".ring-wrap").classList.remove("tense");
   
       const tick = () => {
         const t = Math.min((performance.now() - start) / TOTAL_MS, 1);
   
         if (!isFrozen(t) || t >= 1) {
           shown = Math.max(shown, Math.floor(targetPercent(t)));
         }
         setProgress(shown);
   
         // status message for the current percentage
         let idx = 0;
         for (let i = 0; i < STATUS_MESSAGES.length; i++) {
           if (shown >= STATUS_MESSAGES[i][0]) idx = i;
         }
         if (idx !== msgIndex) {
           msgIndex = idx;
           setStatus(STATUS_MESSAGES[idx][1].replace("{h}", `@${handle}`));
         }
   
         // scan log lines
         while (checkIndex < CHECKS.length && shown >= (checkIndex + 1) * checkEvery) {
           addCheck(CHECKS[checkIndex++]);
         }
   
         // shaky ring for the final stretch
         document.querySelector(".ring-wrap").classList.toggle("tense", shown >= 95 && t < 1);
   
         if (t >= 1) {
           setProgress(100);
           setStatus("Analysis complete ✅");
           setTimeout(resolve, 700);
           return;
         }
         // irregular update rhythm feels more "real"
         setTimeout(tick, FAST ? 40 : 120 + Math.random() * 380);
       };
       tick();
     });
   }
   
   /* ══════════════════════════════════════════════════════════
      RESULT
      ══════════════════════════════════════════════════════════ */
   function showResult(handle) {
     const [emoji, text, sub] = pick(RESULTS);
     lastResult = text;
     $("result-handle").textContent = `@${handle}`;
     $("result-emoji").textContent = emoji;
     $("result-text").textContent = text;
     $("result-sub").textContent = sub;
     $("share-msg").textContent = "";
     showScreen("result");
     confetti();
     if (navigator.vibrate) navigator.vibrate([40, 30, 80]);
   }
   
   function confetti() {
     const box = $("confetti");
     const bits = ["✨", "🎉", "💖", "⭐", "🔥", "💫", "🫶"];
     for (let i = 0; i < 40; i++) {
       const el = document.createElement("i");
       el.textContent = pick(bits);
       el.style.left = `${Math.random() * 100}vw`;
       el.style.fontSize = `${14 + Math.random() * 18}px`;
       el.style.animationDuration = `${2.2 + Math.random() * 2}s`;
       el.style.animationDelay = `${Math.random() * 0.6}s`;
       box.appendChild(el);
       setTimeout(() => el.remove(), 5000);
     }
   }
   
   function showInputError(message) {
     const wrap = document.querySelector(".input-wrap");
     $("error").textContent = message;
     wrap.classList.remove("shake");
     void wrap.offsetWidth;
     wrap.classList.add("shake");
   }
   
   /* ══════════════════════════════════════════════════════════
      EVENTS
      ══════════════════════════════════════════════════════════ */
   $("vibe-form").addEventListener("submit", async (e) => {
     e.preventDefault();
     if (running) return;
   
     const handle = normalizeHandle($("handle").value);
     const error = validateHandle(handle);
   
     if (error) {
       showInputError(error);
       return;
     }
   
     $("error").textContent = "";
     running = true;
     currentHandle = handle;
     $("vibe-btn").disabled = true;
   
     saveHandle(handle); // fire-and-forget
   
     $("loading-handle").textContent = `@${handle}`;
     showScreen("loading");
     await runLoader(handle);
     showResult(handle);
   
     running = false;
     $("vibe-btn").disabled = false;
   });
   
   $("handle").addEventListener("input", () => {
     $("error").textContent = "";
   });
   
   $("again-btn").addEventListener("click", () => {
     $("handle").value = "";
     showScreen("input");
     $("handle").focus();
   });
   
   $("share-btn").addEventListener("click", async () => {
     const url = location.origin + location.pathname;
     const text = `I got my profile vibe-checked: "${lastResult}" ✨ Check yours:`;
     try {
       if (navigator.share) {
         await navigator.share({ title: "Vibe Check", text, url });
       } else {
         await navigator.clipboard.writeText(`${text} ${url}`);
         $("share-msg").textContent = "Copied to clipboard! Go flex it 📋";
       }
     } catch {
       /* user closed the share sheet */
     }
   });