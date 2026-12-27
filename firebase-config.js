/* SpeakUp cloud sync config — fill in from Firebase console (free Spark plan).
   1. console.firebase.google.com -> Add project "speakup-english"
   2. Build > Authentication > Get started > enable Email/Password + Google
   3. Build > Firestore Database > Create (production mode, asia-southeast1)
   4. Firestore Rules: allow read/write only own doc:
      rules_version='2'; service cloud.firestore { match /databases/{db}/documents {
        match /speakup/{uid} { allow read, write: if request.auth != null && request.auth.uid == uid; } } }
   5. Project settings > Your apps > Web </> register, copy config below.
   6. Authentication > Settings > Authorized domains: add sichengformuse.github.io
   Until filled, SpeakUp uses local profiles + sync-code export/import. */
window.SPEAKUP_FIREBASE_CONFIG = {
  apiKey: "", authDomain: "", projectId: "", storageBucket: "",
  messagingSenderId: "", appId: ""
};
