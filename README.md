# Sonoro EN

English pronunciation practice: read a passage, hear sample reading, record or upload your reading, and get sound-by-sound phoneme scoring on your device.


Static site for GitHub Pages. No build step. Sample audio in `assets/audio/`; the phoneme engine (`assets/phoneme/engine.js`), 44 MB model pieces load lazily (word map is inlined in index.html) only on Record/Score, then are cached by the service worker (`sw.js`) for instant repeat visits.

## Profiles, diagnostic and voices

- **Device-local profiles:** username + PIN profiles keep each person's
  progress, attempts, vocabulary, custom passages and diagnostic results
  separate in this browser's localStorage. They are not cloud accounts and
  do not sync. PINs are stored only as salted SHA-256 hashes. Profiles can
  be exported/imported as JSON files (no PIN included).
- **Diagnostic test:** about 2 minutes — short B1 excerpt, short B2 excerpt
  (skipped adaptively if B1 is very weak), then 6 sound words, each
  phoneme-scored, giving an estimated CEFR level, weakest sounds and
  recommended passages, saved to the current profile.
- **Drills:** one word at a time — hear it, record it, instant phoneme
  feedback, next. All playback goes through one global audio engine, so
  voices can never overlap; audio buttons lock until playback ends and a
  Stop button is always shown while anything plays.
- **Custom passages:** heard in the Kokoro `bf_emma` neural voice, generated
  in the browser. The kokoro-js library and q8 model (~92 MB) download
  lazily from CDN/Hugging Face on first use and are then cached by the
  browser; if that fails, the browser voice is offered as a fallback.
- **Difficulty labels:** audited from sentence length, word length,
  polysyllabic and uncommon vocabulary; clear mislabels are relabelled by
  one CEFR step and every passage shows its level reason.
- **Drill audio:** `assets/audio/words-sprite-v3-*.m4a` and
  `assets/audio/sounds-v3.m4a` contain the regenerated Kokoro `af_heart` (clearest voice for isolated words)
  drill/minimal-pair/sound clips.

## Beta readiness

- First visit shows a short guide; Beta / Guide / Privacy / Terms links stay at the bottom of the app.
- Privacy notice explains local storage, microphone/browser speech recognition, optional Firebase cloud sync, model downloads, no ads/no sale of personal data, and deletion controls.
- Terms cover beta changes, score/AI limitations, account safety, sensitive-data warnings, personal-practice content use, feedback, and no-warranty wording.
- Performance: CDN/Firebase preconnect hints, lazy/async images, and off-screen card rendering containment. Heavy speech/voice models remain lazy-loaded.
- Before a paid/public launch: add a real contact/support address, confirm operator/legal entity and jurisdiction, review child-consent and consumer-refund rules for target countries, and have the notices legally reviewed.

## Free public beta launch (sonoro-free-launch-v1)

- Email reminders: Worker + KV + Brevo free tier (300/day), double opt-in,
  unsubscribe link in every email, test only to confirmed addresses.
  Owner setup before it can send: create Brevo account, verify a sender
  (single sender works without a domain; authenticated domain is better),
  set Worker secret `BREVO_API_KEY` and var `EMAIL_FROM`, redeploy Worker.
  Until then the app honestly reports email is not set up yet.
- Abuse/cost guards: Worker per-IP rate limits (AI 60/10min, voice 30/10min,
  email sign-up 5/hour, test 3/hour) and daily caps (AI 2000, voice 500,
  email 250; env-tunable). Best-effort, not a WAF.
- Privacy/Terms updated for cloud AI/voice, email reminders and quotas.
  Support email + operator legal name/jurisdiction are honest placeholders
  to fill before any paid launch; no payments in the free beta.
