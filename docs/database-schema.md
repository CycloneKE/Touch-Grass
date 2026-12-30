# East African Multilingual Content Database Schema (Firestore)

This document describes the production database schema designed for **Touch Grass** on Cloud Firestore (`ai-studio-touchgrass-83196e85-679d-4431-864a-fa78209e558f`). It stores **East African trivia**, **local riddles** (*vitendawili*, *methali*, oral puzzles), and **icebreaker challenges** with scalable support for multiple regional languages (`en`, `sw`, `sw-KE`, `sw-TZ`, `x-sheng`, `lg`, `ki`, `luo`, `kam`, `luy`, `kln`, `mas`, `so`, `rw`, `am`).

The machine-readable blueprint lives in [`firebase-blueprint.json`](../firebase-blueprint.json), TypeScript types & helpers live in [`src/shared/contentSchema.ts`](../src/shared/contentSchema.ts), composite indexes in [`firestore.indexes.json`](../firestore.indexes.json), and zero-trust security rules in [`firestore.rules`](../firestore.rules).

---

## 1. Core Design Principles

1. **Core + Translations Subcollection Split**: Each content item stores a compact, language-agnostic envelope at `/content_items/{itemId}`. Localized strings live in `/content_items/{itemId}/translations/{locale}`. Adding a new language (e.g., Luganda or Dholuo) never bloats the base document, stays far below Firestore's 1 MiB limit, and allows independent editorial review per language.
2. **Polymorphic Discriminator with Typed Sub-Maps**: `kind` (`'trivia' | 'riddle' | 'icebreaker'`) enforces exactly one matching structured map (`triviaMeta`, `riddleMeta`, or `icebreakerMeta`) so all three game types share one searchable catalog while preserving rich type-specific attributes.
3. **Aligned Option Indexing**: For multiple-choice items, `correctOptionIndex` lives once on the parent `/content_items/{itemId}` doc (`-1` for open-ended / icebreaker items). Every locale's `options[]` array preserves the exact same order, making answer grading language-independent and preventing drift.
4. **No Unbounded Arrays**: Pack membership uses the `/content_packs/{packId}/items/{itemId}` join subcollection rather than embedding hundreds of IDs on a pack document. All remaining arrays on documents have strict blueprint and rules `.size()` caps.
5. **Decoupled Hot-Doc Telemetry**: Gameplay counters (`playCount`, `correctCount`, `skipCount`, `reportCount`) live in `/content_metrics/{itemId}` so round updates never rewrite or re-index catalog documents.
6. **PII Isolation**: Community submissions (`/content_submissions/{submissionId}`) never store email addresses or phone numbers. Private contributor verification details remain locked inside admin-only `/contributors/{contributorId}`.
7. **BCP-47 Dialect Fallback & Dual-Language Rooms**: Regional locales carry explicit fallback chains (e.g., `x-sheng → sw-KE → sw → en`) and support simultaneous primary/secondary display for mixed-language rooms.

---

## 2. Entity Relationship Diagram

```mermaid
erDiagram
  SUPPORTED_LOCALES ||--o{ CONTENT_TRANSLATIONS : "validates locale"
  REGIONS ||--o{ CONTENT_ITEMS : "tags countryCodes / regionCodes"
  CONTENT_MEDIA ||--o{ CONTENT_ITEMS : "optional mediaId"
  CONTENT_MEDIA ||--o{ CONTENT_PACKS : "optional coverMediaId"
  CONTENT_ITEMS ||--|{ CONTENT_TRANSLATIONS : "subcollection translations/{locale}"
  CONTENT_ITEMS ||--o{ CONTENT_REVISIONS : "subcollection revisions/{revId}"
  CONTENT_ITEMS ||--|| CONTENT_METRICS : "1:1 decoupled counters"
  CONTENT_PACKS ||--o{ CONTENT_PACK_ITEMS : "subcollection items/{itemId}"
  CONTENT_ITEMS ||--o{ CONTENT_PACK_ITEMS : "referenced by itemId"
  CONTENT_SUBMISSIONS }o--o| CONTENT_ITEMS : "optional targetItemId (translations)"
  CONTENT_SUBMISSIONS }o--o| CONTRIBUTORS : "private PII link (admin-only)"
```

---

## 3. Collection Architecture & Access Matrix

| Collection Path | Purpose | Client Read | Client Write |
| --- | --- | --- | --- |
| `/supported_locales/{locale}` | Regional language registry & fallback chains | Public when `isActive == true` | Admin only |
| `/regions/{regionCode}` | East Africa → country → county taxonomy | Public when `isActive == true` | Admin only |
| `/content_media/{mediaId}` | External image, SVG, & audio metadata + credits | Public when `isActive == true` | Admin only |
| `/content_items/{itemId}` | Core trivia, riddle, & icebreaker envelopes | Public when `status == 'published'` | Admin only (action-based, monotonic `version`) |
| `/content_items/{itemId}/translations/{locale}` | Per-language prompts, options, notes, & call/response | Public when **parent** is `published` | Admin only |
| `/content_items/{itemId}/revisions/{revisionId}` | Immutable editorial audit trail | Admin only | Admin create only (no update/delete) |
| `/content_packs/{packId}` | Curated playable bundles (localized titles) | Public when `status == 'published'` | Admin only |
| `/content_packs/{packId}/items/{itemId}` | Ordered pack membership join docs | Public when **parent** is `published` | Admin only |
| `/content_submissions/{submissionId}` | PII-free intake queue (new items & translations) | Verified owner (`submitterUid`) or Admin | Verified create (`pending`); Admin moderate |
| `/content_metrics/{itemId}` | Decoupled play/correct/skip/report counters | Admin only | Server only (`false`) |

The server alone also reads and writes `/weekly_players` (this week's nicknames and points, deleted when the week closes) and `/daily_totals` (how many people got each number right on a day, deleted after a week). `/daily_leaderboard` belonged to the board these replaced and is emptied when the server starts.

All legacy server-managed collections (`/community_riddles`, `/contributors`, `/question_reports`, `/songs`, `/county_facts`, `/daily_leaderboard`, `/system_meta`, `/admins`) remain untouched and locked down, and `/users/{userId}` remains strictly owner-only.

---

## 4. Regional Language Support & Fallback Chains

Seeded via `EAST_AFRICAN_LOCALES` in `src/shared/contentSchema.ts`:

| Locale | English Name | Native Name | Script | Fallback Chain | Primary Countries |
| --- | --- | --- | --- | --- | --- |
| `en` | English | English | `Latn` | `en` | KE, UG, TZ, RW, SS |
| `sw` | Swahili | Kiswahili | `Latn` | `sw → en` | KE, TZ, UG, RW, BI, CD |
| `sw-KE` | Kenyan Swahili | Kiswahili (Kenya) | `Latn` | `sw-KE → sw → en` | KE |
| `sw-TZ` | Tanzanian Swahili | Kiswahili (Tanzania) | `Latn` | `sw-TZ → sw → en` | TZ |
| `x-sheng` | Sheng | Sheng | `Latn` | `x-sheng → sw-KE → sw → en` | KE |
| `lg` | Luganda | Oluganda | `Latn` | `lg → en` | UG |
| `ki` | Kikuyu | Gĩkũyũ | `Latn` | `ki → sw-KE → sw → en` | KE |
| `luo` | Dholuo | Dholuo | `Latn` | `luo → sw-KE → sw → en` | KE, TZ |
| `kam` | Kamba | Kikamba | `Latn` | `kam → sw-KE → sw → en` | KE |
| `luy` | Luhya | Luluhya | `Latn` | `luy → sw-KE → sw → en` | KE, UG |
| `kln` | Kalenjin | Kalenjin | `Latn` | `kln → sw-KE → sw → en` | KE |
| `mas` | Maasai (Maa) | Ol Maa | `Latn` | `mas → sw → en` | KE, TZ |
| `so` | Somali | Af Soomaali | `Latn` | `so → sw-KE → en` | SO, KE, ET |
| `rw` | Kinyarwanda | Ikinyarwanda | `Latn` | `rw → sw → en` | RW, UG, CD |
| `am` | Amharic | አማርኛ | `Ethi` | `am → en` | ET |

Use `resolveLocalizedContent(item, translations, preferredLocale, secondaryLocale?)` to automatically walk the fallback chain and optionally fetch a subtitle language (e.g., `x-sheng` prompt + `en` hint/note).

---

## 5. Sample Documents

### A. East African Trivia (`/content_items/trv-ke-sgr-001`)

```json
{
  "id": "trv-ke-sgr-001",
  "kind": "trivia",
  "format": "county_clash",
  "status": "published",
  "tier": "rahisi",
  "easinessScore": 4,
  "defaultLocale": "en",
  "availableLocales": ["en", "sw", "x-sheng"],
  "countryCodes": ["KE"],
  "regionCodes": ["KE-001", "KE-047"],
  "modes": ["squad", "big_room"],
  "occasions": ["squad", "family", "pub"],
  "energies": ["chill", "lit"],
  "tags": ["railways", "transport", "coast", "nairobi"],
  "isSpicy": false,
  "requiresAgeGate": false,
  "canonicalPromptPreview": "Which two Kenyan cities are linked by the Madaraka Express passenger line?",
  "canonicalAnswerPreview": "Mombasa and Nairobi",
  "correctOptionIndex": 0,
  "sourceAttribution": "KNBS Kenya Facts & Figures 2025",
  "triviaMeta": {
    "answerType": "multiple_choice",
    "category": "Transport",
    "countyName": "Mombasa (001)"
  },
  "schemaVersion": 1,
  "version": 1,
  "createdByUid": "admin_uid_01",
  "updatedByUid": "admin_uid_01",
  "createdAt": "<SERVER_TIMESTAMP>",
  "updatedAt": "<SERVER_TIMESTAMP>",
  "publishedAt": "<SERVER_TIMESTAMP>"
}
```

Translation `/content_items/trv-ke-sgr-001/translations/sw`:

```json
{
  "locale": "sw",
  "baseLocale": "en",
  "prompt": "Ni miji ipi miwili ya Kenya inayounganishwa na treni ya abiria ya Madaraka Express?",
  "options": ["Mombasa na Nairobi", "Kisumu na Nakuru", "Eldoret na Nairobi", "Malindi na Mombasa"],
  "answer": "Mombasa na Nairobi",
  "acceptedKeywords": ["mombasa nairobi", "sgr"],
  "culturalNote": "Treni ya SGR ya Madaraka Express ilizinduliwa mwaka 2017.",
  "translationStatus": "native_reviewed",
  "isCanonical": false,
  "containsSlang": false,
  "regionSpecific": true,
  "updatedAt": "<SERVER_TIMESTAMP>"
}
```

### B. Local Riddle (`/content_items/rid-sw-uyoga-001`)

```json
{
  "id": "rid-sw-uyoga-001",
  "kind": "riddle",
  "format": "kitendawili",
  "status": "published",
  "tier": "rahisi",
  "easinessScore": 5,
  "defaultLocale": "sw",
  "availableLocales": ["sw", "en", "ki"],
  "countryCodes": ["KE", "TZ", "UG"],
  "regionCodes": ["EA"],
  "originCommunity": "Swahili coast",
  "modes": ["couples", "squad", "big_room"],
  "occasions": ["family", "squad", "icebreaker"],
  "energies": ["chill", "lit"],
  "tags": ["classic", "nature", "oral-tradition"],
  "isSpicy": false,
  "requiresAgeGate": false,
  "canonicalPromptPreview": "Nyumba yangu ina nguzo moja tu.",
  "canonicalAnswerPreview": "Uyoga (Mushroom)",
  "correctOptionIndex": 0,
  "riddleMeta": {
    "tradition": "Swahili coast",
    "riddleType": "kitendawili",
    "hasCallResponse": true,
    "literalEnglishOrigin": "My house has only a single pillar."
  },
  "schemaVersion": 1,
  "version": 1,
  "createdByUid": "admin_uid_01",
  "updatedByUid": "admin_uid_01",
  "createdAt": "<SERVER_TIMESTAMP>",
  "updatedAt": "<SERVER_TIMESTAMP>",
  "publishedAt": "<SERVER_TIMESTAMP>"
}
```

Translation `/content_items/rid-sw-uyoga-001/translations/sw`:

```json
{
  "locale": "sw",
  "prompt": "Nyumba yangu ina nguzo moja tu.",
  "riddleCall": "Kitendawili!",
  "riddleResponse": "Tega!",
  "options": ["Uyoga", "Mwavuli", "Mti", "Meza"],
  "answer": "Uyoga",
  "acceptedKeywords": ["uyoga", "mushroom"],
  "culturalNote": "Kitendawili hiki maarufu Afrika Mashariki hulinganisha shina la uyoga na nguzo moja ya nyumba.",
  "translationStatus": "verified",
  "isCanonical": true,
  "containsSlang": false,
  "regionSpecific": false,
  "updatedAt": "<SERVER_TIMESTAMP>"
}
```

### C. Icebreaker Challenge (`/content_items/ice-ea-matatu-001`)

```json
{
  "id": "ice-ea-matatu-001",
  "kind": "icebreaker",
  "format": "icebreaker",
  "status": "published",
  "tier": "rahisi",
  "easinessScore": 5,
  "defaultLocale": "en",
  "availableLocales": ["en", "sw", "x-sheng"],
  "countryCodes": ["KE", "UG", "TZ"],
  "regionCodes": ["EA"],
  "modes": ["couples", "squad", "big_room"],
  "occasions": ["icebreaker", "squad", "couples"],
  "energies": ["lit"],
  "tags": ["debate", "commute", "music"],
  "isSpicy": false,
  "requiresAgeGate": false,
  "canonicalPromptPreview": "You have the AUX on a 3-hour road trip from Nairobi to Nakuru. What's song #1?",
  "correctOptionIndex": -1,
  "icebreakerMeta": {
    "subType": "dare_story",
    "minPlayers": 2,
    "maxPlayers": 20,
    "estimatedSeconds": 60,
    "requiresPartnerSync": false,
    "followUpAllowed": true
  },
  "schemaVersion": 1,
  "version": 1,
  "createdByUid": "admin_uid_01",
  "updatedByUid": "admin_uid_01",
  "createdAt": "<SERVER_TIMESTAMP>",
  "updatedAt": "<SERVER_TIMESTAMP>",
  "publishedAt": "<SERVER_TIMESTAMP>"
}
```

---

## 6. Migration Path From Existing Hardcoded Decks

1. **Seed Reference Docs (One-Time)**: Write `EAST_AFRICAN_LOCALES` into `/supported_locales/{locale}` and `EAST_AFRICAN_REGIONS` into `/regions/{regionCode}`.
2. **Backfill `PromptItem` Decks**: Transform `CURATED_DECK`, `COUNTY_FACTS`, `PUB_NOSTALGIA_DECK`, `SPORTS_CLASSICS_DECK`, and `TWIST_DECK` into `/content_items/{id}` with parallel `/translations/en` and `/translations/sw` docs (plus `/translations/x-sheng` for Sheng Dictionary words).
3. **Move Approved Community Riddles**: Promote approved docs from `/community_riddles` into `/content_items` (`kind: 'riddle'`), keeping private contact PII exclusively in `/contributors`.
4. **Build Regional Packs**: Group items by theme/country in `/content_packs/{packId}/items/{itemId}` (e.g., *Nairobi Pub Night*, *Coastal Vitendawili*, *Kampala & EAC Classics*, *2000s Cartoon Tile Reveal*).
5. **Switch Reads Gradually**: Fetch published packs/items with bounded `limit(...)` queries and cache them in memory/IndexedDB using `contentRecordToPromptItem(...)` so live games stay instant and well within Firestore free-tier read quotas.
