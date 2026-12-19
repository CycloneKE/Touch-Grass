# Touch Grass Security Specification (Firestore Rules)

## 1. Architecture & Data Invariants
1. **Legacy Server-Managed Collections Remain Locked**: `/community_riddles`, `/contributors`, `/question_reports`, `/songs`, `/county_facts`, `/daily_leaderboard`, `/system_meta`, and `/admins` are managed exclusively by the server and deny all client SDK reads/writes (`allow read, write: if false;`).
2. **Owner-Only Player Profiles (`/users/{userId}`)**:
   - A `UserProfile` document may only be read, created, updated, or deleted by the authenticated owner whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
   - Blanket collection listing (`allow list`) is strictly forbidden (`false`).
   - `uid`, `createdAt`, and `authProvider` are immutable; `createdAt` and `updatedAt` must equal `request.time`.
   - **Match History Subcollection (`/users/{userId}/matches/{matchId}`)**: Strictly owner-only `get`, `list` (bound to parent path wildcard), and `create`. Records are immutable (`allow update, delete: if false;`), validate `uid == request.auth.uid`, enforce `correctCount <= answeredCount` and `rank <= playerCount`, and require `createdAt == request.time`.
3. **Multilingual East African Content Catalog**:
   - **Reference Taxonomies** (`/supported_locales/{locale}`, `/regions/{regionCode}`, `/content_media/{mediaId}`): Public reads are restricted strictly to active documents (`resource.data.isActive == true`) or admins. Writes are strictly `isAdmin()` with full validation blueprints and `request.time` timestamps.
   - **Content Items** (`/content_items/{itemId}`): Polymorphic envelopes for trivia, riddles, and icebreakers. Public `get`/`list` strictly require `resource.data.status == 'published'` (drafts, `in_review`, and `archived` docs are readable only by `isAdmin()`). Writes are strictly `isAdmin()` with action-based update branches, immutable `id`/`createdByUid`/`createdAt`, and bounded array guards.
   - **Translations Subcollection** (`/content_items/{itemId}/translations/{locale}`): Master-Gate relational check fetches the parent `/content_items/{itemId}` doc so unpublished parent items never leak translations. Writes are strictly `isAdmin()`, validated against `CONTENT_SCHEMA_LIMITS` verbatim.
   - **Revisions Subcollection** (`/content_items/{itemId}/revisions/{revisionId}`): Admin-only append-only editorial audit log (no update, no delete).
   - **Content Packs & Ordered Items** (`/content_packs/{packId}` and `/content_packs/{packId}/items/{itemId}`): Public read strictly gated on `status == 'published'` (and parent `get()` for pack items); writes strictly `isAdmin()`.
   - **Decoupled Telemetry Metrics** (`/content_metrics/{itemId}`): Read restricted to `isAdmin()`; client writes strictly denied (`false`) so gameplay telemetry is server-authoritative.
   - **PII-Free Content Submissions** (`/content_submissions/{submissionId}`): No email/phone PII stored here (linked privately via `contributorId` in admin-only `/contributors`). Verified signed-in users may create `pending` submissions bound to their own `submitterUid == request.auth.uid`, may `get`/`list` only their own (`resource.data.submitterUid == request.auth.uid`), and may delete only while still `pending`. Admins may read and moderate (`status`, `moderatorNote`, `updatedAt`).

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/uid_123` or `list` on `/users`.
2. Signed-in user `alice` reading `/users/bob` or updating `/users/alice` with `isAdmin: true`.
3. Any client read or write on legacy server-managed collections (`/contributors`, `/community_riddles`, `/question_reports`, `/songs`, `/county_facts`, `/daily_leaderboard`, `/system_meta`, `/admins`).
4. Anonymous/non-admin `get` or `list` query on `/content_items` attempting to fetch `status: 'draft'` or omitting `where('status', '==', 'published')`.
5. Non-admin `get` of `/content_items/draft_item/translations/sw` (blocked by Master-Gate parent lookup).
6. Admin or client writing `/content_items/{itemId}` with `availableLocales` array of 25 entries (exceeds max 20) or `easinessScore: 9`.
7. Admin or client writing `/content_items/{itemId}` with a ghost field (`popularityHack: 999`).
8. Non-admin attempting to update or delete `/content_items/{itemId}/revisions/{revId}` (immutable audit trail).
9. Verified user submitting `/content_submissions/{id}` with `status: 'approved'` (state shortcutting) or spoofed `submitterUid: "bob"`.
10. Verified user submitting `/content_submissions/{id}` with `email: "leak@example.com"` (shadow PII field rejected by `hasOnly`).
11. Verified user running `list` on `/content_submissions` without `where('submitterUid', '==', request.auth.uid)`.
12. Any client write to `/content_metrics/{itemId}` attempting to forge `playCount` or `correctCount`.
13. Signed-in user `alice` reading, listing, or creating a match inside `/users/bob/matches/{matchId}`, or attempting to update/delete an existing match in `/users/alice/matches/{matchId}`.
14. Signed-in user writing `/users/alice/matches/{matchId}` with `correctCount > answeredCount`, `rank > playerCount`, or a ghost field.
