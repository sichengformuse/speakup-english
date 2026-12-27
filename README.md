# SpeakUp English

English pronunciation practice: read a passage, hear sample reading, record or upload your reading, and get sound-by-sound phoneme scoring on your device.

Live site: https://sichengformuse.github.io/speakup-english/

Static site for GitHub Pages. No build step. Sample audio in `assets/audio/`, phoneme model pieces in `assets/phoneme/` load lazily on first score.

## Profiles, diagnostic and voices

- **Device-local profiles:** username + PIN profiles keep each person's
  progress, attempts, vocabulary, custom passages and diagnostic results
  separate in this browser's localStorage. They are not cloud accounts and
  do not sync. PINs are stored only as salted SHA-256 hashes. Profiles can
  be exported/imported as JSON files (no PIN included).
- **Diagnostic test:** A2 → B1 → B2 → C1 passages plus minimal pairs, each
  phoneme-scored, giving an estimated CEFR level, weakest sounds and
  recommended passages, saved to the current profile.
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
