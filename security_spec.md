# QuranPulse Security & Firestore Invariants Specification

> **Scope:** Authoritative security contract synchronized verbatim with [`firebase-blueprint.json`](./firebase-blueprint.json), [`firestore.rules`](./firestore.rules), and [`server.ts`](./server.ts). See [`SECURITY.md`](./SECURITY.md) for disclosure policy and operational security posture.

---

## 1. Firestore Data Invariants (All 7 Collections)

The database enforces a global default-deny catch-all (`match /{document=**} { allow read, write: if false; }`) and strict per-owner access across 1 root entity and 6 subcollections:

| # | Path Pattern | Entity | Key Format | Mutable Keys on `update` |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `/users/{userId}` | `UserProfile` | `isValidId` (`1..128` chars) | Profile progress/preferences + `updatedAt` (never `ownerId`, `createdAt`) |
| 2 | `/users/{userId}/journal/{entryId}` | `TadabburEntryDoc` | `isValidId` | `date`, `verseRef`, `note`, `updatedAt` |
| 3 | `/users/{userId}/children/{childId}` | `ChildProfileDoc` | `isValidId` | `name`, `age`, `iqraBook`, `completedPages`, `updatedAt` |
| 4 | `/users/{userId}/prayerLogs/{dateKey}` | `PrayerLogDoc` | `YYYY-MM-DD` | `subuh`, `zohor`, `asar`, `maghrib`, `isyak`, `updatedAt` |
| 5 | `/users/{userId}/ibadahChecklists/{dateKey}` | `IbadahChecklistDoc` | `YYYY-MM-DD` | `items`, `updatedAt` |
| 6 | `/users/{userId}/wakafPledges/{pledgeId}` | `WakafPledgeDoc` | `isValidId` | `status`, `note`, `updatedAt` (locked once `existing().status == 'disalurkan'`) |
| 7 | `/users/{userId}/iqraRecords/{recordId}` | `IqraProgressRecordDoc` | `isValidId` | `status`, `stuckCount`, `note`, `updatedAt` |

### Core Security Pillars

1. **Strict Ownership & PII Isolation:** Every document under `/users/{userId}` and its 6 subcollections is readable and writable **only** by the verified owner (`request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId`). Root collection listing (`allow list` on `/users/{userId}`) is explicitly disabled (`false`); subcollection `list` requires `resource.data.ownerId == request.auth.uid`.
2. **Master Gate Relational Integrity:** No subcollection document (`journal`, `children`, `prayerLogs`, `ibadahChecklists`, `wakafPledges`, `iqraRecords`) can be created or updated unless the parent `/users/{userId}` document exists (`parentUserExists(userId)`).
3. **Immutable Ownership, Keys & Server Timestamps:** `ownerId` and `createdAt` are immutable post-create (and `dateKey` is immutable on `prayerLogs` / `ibadahChecklists`). `createdAt == request.time` on create; `updatedAt == request.time` on both create and update.
4. **Strict Payload Boundaries & Enum Validation:**
   - Exact key whitelisting via paired `keys().hasAll(...)` + `keys().hasOnly(...)` on every entity.
   - Bounded string lengths (`displayName <= 80`, `note <= 2000` on journal / `<= 300` on wakaf / `<= 200` on iqra) and numeric bounds (`xp <= 10M`, `lastReadSurah 0..114`, `age 3..18`, `book 1..6`, `page 1..32`, `qadaFastingDone <= qadaFastingOwed`).
   - Bounded arrays with element validation (`khatamPages <= 604` numbers, `masteredVocabIds <= 100` strings, `iqraCompletedPages <= 192` strings, `ibadahChecklists.items <= 5` restricted strictly via `.hasOnly(['solat-5', 'tilawah', 'dhuha', 'zikir', 'mathurat'])`).
   - Strict enum validation (`appTheme in ['dark', 'sepia', 'light', 'contrast']`, `category in ['wakaf-quran', 'wakaf-tunai', 'fidyah', 'infak-masjid']`, `status in ['dirancang', 'disalurkan']` / `['lancar', 'ulang', 'lulus-ebta']`).
5. **State Machine Integrity:** Once a `WakafPledgeDoc` reaches `status == 'disalurkan'`, further `update` mutations are denied to preserve immutable charitable audit history.

---

## 2. Server-Side API & WebSocket Boundary Invariants (`server.ts` & `src/app/api/*`)

| Surface | Control | Specification |
| :--- | :--- | :--- |
| **`WS /api/live-ws`** | Origin Allowlist | Validates `Origin` header host against `Host` / `X-Forwarded-Host`, `localhost`/`127.0.0.1`, or `APP_URL`. Rejects mismatches with `403 Forbidden`. |
| **`WS /api/live-ws`** | Rate Limit & Concurrency | Max `20` upgrade attempts/minute per client IP (`rateLimit('ws:<ip>', 20, 60_000)`) and max `3` concurrent active WebSocket sessions per IP (`429 Too Many Requests`). |
| **`WS /api/live-ws`** | Payload Cap | `maxPayload: 256 * 1024` (256 KB per frame) enforced by `ws.WebSocketServer`. |
| **`POST /api/ustaz-ai`** | Policy & Rate Limit | `20 req/min/IP`; deterministic pre-LLM JAKIM 2024 Clause 7 refusal check (`checkIslamicMediaPolicy`). |
| **`POST /api/tts` & `/api/asr`** | Bounds & Rate Limit | TTS: `30 req/min/IP`, max `1024` chars. ASR: `20 req/min/IP`, max `~12 MB` binary audio (`16 MB` base64), strict `audio/*` MIME check. |
| **`POST /api/semantic-search`** | Bounds & Rate Limit | `30 req/min/IP`, max `1000` char query, max `~9 MB` binary attachment (`12 MB` base64), `image/*` or `audio/*` only. |
| **Secrets Isolation** | Server-Only Keys | `GEMINI_API_KEY` is accessed strictly inside server routes and `server.ts`; never exposed to `NEXT_PUBLIC_*` client bundles. |

---

## 3. Attack Payload Verification Suite (All MUST Return `PERMISSION_DENIED` or HTTP `403`/`429`)

1. **Cross-User Read (`GET /users/victimUid`):** Authenticated as `attackerUid`, attempts to read another user's profile.
2. **Root Collection Enumeration (`LIST /users`):** Authenticated user attempts to list all user documents.
3. **Shadow Field Injection (`CREATE /users/uid`):** Includes an undeclared ghost field `{ isAdmin: true }`.
4. **Unverified Email Write (`CREATE /users/uid`):** Authenticated token with `email_verified: false`.
5. **Identity Spoofing (`CREATE /users/uid`):** Sets `ownerId: "otherUid"` while authenticated as `uid`.
6. **Immutable Field Tampering (`UPDATE /users/uid`):** Attempts to modify `ownerId` or `createdAt`.
7. **Client Timestamp Forgery (`CREATE /users/uid`):** Sends a backdated client `createdAt` instead of `request.time`.
8. **ID Poisoning (`CREATE /users/uid/journal/<200-char-id>`):** Document ID fails `isValidId()`.
9. **Orphaned Subcollection Write (`CREATE /users/uid/journal/j1`):** Attempts to write a subcollection doc when parent `/users/uid` does not exist.
10. **String Overflow (`CREATE /users/uid/journal/j1`):** Sends a `note` exceeding `2000` characters.
11. **Array Overflow / Type Poisoning (`UPDATE /users/uid`):** Sends `khatamPages` with `> 604` entries or a string as `khatamPages[0]`.
12. **Invalid Enum Value (`UPDATE /users/uid`):** Sets `appTheme: "hacker-theme"` (only `dark`, `sepia`, `light`, `contrast` allowed).
13. **Date Key Mismatch (`CREATE /users/uid/prayerLogs/2026-12-26`):** Sets `dateKey: "1999-01-01"` mismatching the path variable.
14. **Checklist Item Injection (`CREATE /users/uid/ibadahChecklists/2026-12-30`):** Includes an unrecognized item ID (`"arbitrary-item"`) or `items.size() > 5`.
15. **Finalized Wakaf Tampering (`UPDATE /users/uid/wakafPledges/p1`):** Attempts to modify a pledge whose `existing().status == 'disalurkan'`.
16. **Cross-Origin WebSocket Hijack (`UPGRADE /api/live-ws`):** Sends `Origin: https://evil.example` -> must terminate with `403 Forbidden`.
17. **WebSocket Concurrency Flood (`UPGRADE /api/live-ws`):** Opens 4th concurrent session from the same IP -> must reject with `429 Too Many Requests`.
