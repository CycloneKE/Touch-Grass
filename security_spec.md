# Touch Grass Security Specification (Firestore Rules)

## 1. Architecture & Data Invariants
1. **Server-Managed Collections Remain Locked**: `/community_riddles`, `/contributors`, `/question_reports`, `/songs`, `/county_facts`, `/daily_leaderboard`, `/system_meta`, and `/admins` are managed exclusively by the Express server (`firebase-admin`) and deny all client SDK reads/writes (`allow read, write: if false;`).
2. **Owner-Only Player Profiles (`/users/{userId}`)**:
   - A `UserProfile` document may only be read, created, updated, or deleted by the authenticated owner whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
   - Blanket collection listing (`allow list`) is strictly forbidden (`false`) to prevent user/email scraping.
   - `uid`, `createdAt`, and `authProvider` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
   - No self-assigned admin or role fields are permitted; strict `hasAll`/`hasOnly` and `.size()` bounds guard every field.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/uid_123`.
2. Signed-in user `alice` reading `/users/bob`.
3. Signed-in user `alice` running `list` query on `/users`.
4. Create `/users/alice` with unverified email (`email_verified: false`).
5. Create `/users/alice` with spoofed `uid: "bob"` or mismatched `email`.
6. Create `/users/alice` with ghost field (`isAdmin: true` or `role: "admin"`).
7. Create `/users/alice` with poisoned `displayName` exceeding 32 chars.
8. Create `/users/alice` with forged client timestamp (`createdAt != request.time`).
9. Create `/users/alice` with pre-inflated stats (`gamesPlayed: 99`, `winsCount: 50`).
10. Update `/users/alice` attempting to mutate `uid`, `createdAt`, or `authProvider`.
11. Update `/users/alice` setting `winsCount > gamesPlayed` or incrementing by more than 1.
12. Any client read or write on `/community_riddles`, `/contributors`, `/question_reports`, `/songs`, `/county_facts`, `/daily_leaderboard`, `/system_meta`, or `/admins`.
