# Touch Grass Security Specification (Firestore Rules)

All durable reads and writes run exclusively on the Express server (`server.ts`) via `firebase-admin` using `FIREBASE_SERVICE_ACCOUNT_JSON`, targeting project `touch-grass-cddd5` and its `(default)` Firestore database.

Direct client SDK reads and writes to Firestore are completely disabled (`allow read, write: if false;`) across all paths.
