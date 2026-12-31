# Firebase Firestore Schema & Sync Reference

> **Canonical Sources:** [`firebase-blueprint.json`](../../firebase-blueprint.json) · [`firestore.rules`](../../firestore.rules) · [`src/lib/firebase-sync.ts`](../../src/lib/firebase-sync.ts) · [`security_spec.md`](../../security_spec.md)

---

## 1. Collection Hierarchy

All cloud data is isolated under each verified user's UID (`/users/{userId}`). Global default-deny blocks any path outside this hierarchy.

```text
/users/{userId}                                 # UserProfile (Root Master Document)
├── /journal/{entryId}                          # TadabburEntryDoc
├── /children/{childId}                         # ChildProfileDoc (Family Mode Iqra)
├── /prayerLogs/{dateKey}                       # PrayerLogDoc (YYYY-MM-DD)
├── /ibadahChecklists/{dateKey}                 # IbadahChecklistDoc (YYYY-MM-DD)
├── /wakafPledges/{pledgeId}                    # WakafPledgeDoc
└── /iqraRecords/{recordId}                     # IqraProgressRecordDoc (Kad Kemajuan)
```

---

## 2. Entity Field Specifications

### 2.1 `UserProfile` (`/users/{userId}`)

| Field | Type | Validation / Bounds | Updateable |
| :--- | :--- | :--- | :---: |
| `ownerId` | `string` | `1..128` chars, `^[a-zA-Z0-9_\-]+$`, must equal `userId` & `auth.uid` | ❌ Immutable |
| `displayName` | `string` | `1..80` chars | ✅ |
| `prayerZone` | `string` | `3..16` chars, `^[A-Z0-9]+$` (e.g. `WPKL01`) | ✅ |
| `appTheme` | `enum` | `'dark' \| 'sepia' \| 'light' \| 'contrast'` | ✅ |
| `xp` | `number` | `0..10,000,000` | ✅ |
| `level` | `number` | `1..10,000` | ✅ |
| `streak` | `number` | `0..36,500` | ✅ |
| `lastReadSurah` | `number` | `0..114` | ✅ |
| `lastReadVerse` | `number` | `0..286` | ✅ |
| `khatamTargetDays` | `number` | `1..730` | ✅ |
| `khatamPages` | `number[]` | Max `604` elements (`[0]` checked as `number`) | ✅ |
| `masteredVocabIds` | `string[]` | Max `100` elements (`[0]` checked as `string`) | ✅ |
| `iqraCompletedPages` | `string[]` | Max `192` elements (`[0]` checked as `string`) | ✅ |
| `menstruationPause` | `boolean` | Mod Uzur / Haid toggle | ✅ |
| `qadaFastingOwed` | `number` | `0..365` | ✅ |
| `qadaFastingDone` | `number` | `0..qadaFastingOwed` | ✅ |
| `tasbihTotal` | `number` | `0..100,000,000` | ✅ |
| `createdAt` | `timestamp` | `== request.time` on create | ❌ Immutable |
| `updatedAt` | `timestamp` | `== request.time` on create & update | ✅ |

---

### 2.2 Subcollections (All Require `parentUserExists(userId)`)

| Subcollection | Required Fields & Strict Bounds | Special Rules |
| :--- | :--- | :--- |
| **`journal/{entryId}`** | `ownerId`, `date` (`1..40`), `verseRef` (`<= 120`), `note` (`1..2000`), `createdAt`, `updatedAt` | `update` allows only `['date', 'verseRef', 'note', 'updatedAt']` |
| **`children/{childId}`** | `ownerId`, `name` (`1..60`), `age` (`3..18`), `iqraBook` (`1..6`), `completedPages` (`<= 192` strings), `createdAt`, `updatedAt` | `update` allows only `['name', 'age', 'iqraBook', 'completedPages', 'updatedAt']` |
| **`prayerLogs/{dateKey}`** | `ownerId`, `dateKey` (`YYYY-MM-DD`, must match path), `subuh`, `zohor`, `asar`, `maghrib`, `isyak` (`bool`), `createdAt`, `updatedAt` | `dateKey` immutable; `update` allows only the 5 booleans + `updatedAt` |
| **`ibadahChecklists/{dateKey}`** | `ownerId`, `dateKey` (`YYYY-MM-DD`, must match path), `items` (`list`, `<= 5`, `.hasOnly(['solat-5', 'tilawah', 'dhuha', 'zikir', 'mathurat'])`), `createdAt`, `updatedAt` | `dateKey` immutable; `update` allows only `['items', 'updatedAt']` |
| **`wakafPledges/{pledgeId}`** | `ownerId`, `category` (`wakaf-quran \| wakaf-tunai \| fidyah \| infak-masjid`), `packageId` (`1..64`), `title` (`1..120`), `quantity` (`1..1000`), `amountRm` (`1..1000000`), `dedicationType` (`diri \| arwah \| keluarga`), `dedicatedTo` (`<= 80`), `organization` (`1..100`), `status` (`dirancang \| disalurkan`), `date` (`1..40`), `note` (`<= 300`), `createdAt`, `updatedAt` | **Immutable once finalized:** `update` denied if `existing().status == 'disalurkan'`; only `['status', 'note', 'updatedAt']` mutable while `'dirancang'` |
| **`iqraRecords/{recordId}`** | `ownerId`, `profileId` (`1..64`, `^[a-zA-Z0-9_\-]+$`), `profileName` (`1..60`), `book` (`1..6`), `page` (`1..32`), `status` (`lancar \| ulang \| lulus-ebta`), `stuckCount` (`0..64`), `note` (`<= 200`), `date` (`1..40`), `createdAt`, `updatedAt` | `update` allows only `['status', 'stuckCount', 'note', 'updatedAt']` |

---

## 3. Sync & Quota Architecture (`src/lib/firebase-sync.ts`)

1. **Initial Hydration (`pullUserCloudState`):** Executes parallel `Promise.all` reads across `/users/{uid}` and all 6 subcollections (using `where('ownerId', '==', uid)` to satisfy rule query constraints).
2. **Smart Merge (`mergeCloudAndLocalState`):** Deterministic union for arrays (`khatamPages`, `masteredVocabIds`, `iqraCompletedPages`, `ibadahChecklistLogs`), `Math.max` for monotonic counters (`xp`, `streak`, `tasbihTotal`), and deduplicated merge by ID/dateKey for logs and records.
3. **Incremental Diff Cache (`syncCacheByUid`):**
   - Stores serialized per-document hashes in memory keyed by `uid` (bounded to latest `7` days for `prayerLogs` and `ibadahChecklists`, latest `40` journal entries, `10` children, `50` wakaf pledges, `60` iqra records).
   - Incremental debounced pushes (`FirebaseSyncProvider.tsx`) skip any document whose serialized payload matches the cache, eliminating ~80+ redundant `getDoc` reads per edit.
   - `clearSyncCache()` flushes the cache immediately on sign-out so multi-account switching never leaks state.
