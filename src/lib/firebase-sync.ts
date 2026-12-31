'use client'

import type { User } from 'firebase/auth'
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from './firebase'
import { handleFirestoreError, OperationType } from './firestore-errors'
import {
  useQuranPulseStore,
  type AppTheme,
  type ChildProfile,
  type IqraProgressRecord,
  type PrayerKey,
  type TadabburEntry,
  type WakafPledgeRecord,
} from '@/stores/quranpulse-store'

const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/
const VALID_ZONE_REGEX = /^[A-Z0-9]+$/
const VALID_DATE_KEY_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/
const VALID_CHECKLIST_IDS = new Set(['solat-5', 'tilawah', 'dhuha', 'zikir', 'mathurat'])

/**
 * Per-UID in-memory sync cache populated during pullUserCloudState and updated after writes.
 * Prevents redundant getDoc/updateDoc calls on unchanged subcollection documents (~80+ reads -> 1 write).
 */
interface UserSyncCache {
  profileExists: boolean
  profileJson: string | null
  journalIds: Set<string>
  children: Map<string, string>
  prayerLogs: Map<string, string>
  ibadahChecklists: Map<string, string>
  wakaf: Map<string, { status: string; note: string }>
  iqraRecordIds: Set<string>
}

const syncCacheByUid = new Map<string, UserSyncCache>()

function getOrCreateCache(uid: string): UserSyncCache {
  let cache = syncCacheByUid.get(uid)
  if (!cache) {
    cache = {
      profileExists: false,
      profileJson: null,
      journalIds: new Set(),
      children: new Map(),
      prayerLogs: new Map(),
      ibadahChecklists: new Map(),
      wakaf: new Map(),
      iqraRecordIds: new Set(),
    }
    syncCacheByUid.set(uid, cache)
  }
  return cache
}

export function clearSyncCache(uid?: string): void {
  if (uid) syncCacheByUid.delete(uid)
  else syncCacheByUid.clear()
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 128)
  return VALID_ID_REGEX.test(cleaned) ? cleaned : `id_${Date.now()}`
}

function sanitizeZone(raw: string): string {
  const upper = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16)
  return upper.length >= 3 && VALID_ZONE_REGEX.test(upper) ? upper : 'WPKL01'
}

export function sanitizeTheme(raw: string): AppTheme {
  return raw === 'sepia' || raw === 'light' || raw === 'contrast' ? raw : 'dark'
}

export function sanitizeChecklistItems(items: readonly unknown[]): string[] {
  const unique: string[] = []
  for (const item of items) {
    if (typeof item === 'string' && VALID_CHECKLIST_IDS.has(item) && !unique.includes(item)) {
      unique.push(item)
      if (unique.length >= 5) break
    }
  }
  return unique.sort()
}

export function buildProfilePayload(uid: string, displayNameFallback: string) {
  const s = useQuranPulseStore.getState()
  const displayName = (s.userName || displayNameFallback || 'Pengguna').trim().slice(0, 80) || 'Pengguna'
  const qadaOwed = Math.max(0, Math.min(365, Math.round(s.qadaFastingOwed || 0)))
  const qadaDone = Math.max(0, Math.min(qadaOwed, Math.round(s.qadaFastingDone || 0)))

  return {
    ownerId: uid,
    displayName,
    prayerZone: sanitizeZone(s.prayerZone || s.selectedZone || 'WPKL01'),
    appTheme: sanitizeTheme(s.appTheme),
    xp: Math.max(0, Math.min(10000000, Math.round(s.xp || 0))),
    level: Math.max(1, Math.min(10000, Math.round(s.level || 1))),
    streak: Math.max(0, Math.min(36500, Math.round(s.streak || 0))),
    lastReadSurah: Math.max(0, Math.min(114, Math.round(s.lastReadSurah || 0))),
    lastReadVerse: Math.max(0, Math.min(286, Math.round(s.lastReadVerse || 0))),
    khatamTargetDays: Math.max(1, Math.min(730, Math.round(s.khatamTargetDays || 30))),
    khatamPages: s.khatamPages
      .filter((p) => typeof p === 'number' && Number.isFinite(p))
      .slice(0, 604),
    masteredVocabIds: s.masteredVocabIds
      .filter((v) => typeof v === 'string' && v.length > 0)
      .slice(0, 100),
    iqraCompletedPages: s.iqraCompletedPages
      .filter((p) => typeof p === 'string' && p.length > 0)
      .slice(0, 192),
    menstruationPause: Boolean(s.menstruationPause),
    qadaFastingOwed: qadaOwed,
    qadaFastingDone: qadaDone,
    tasbihTotal: Math.max(0, Math.min(100000000, Math.round(s.tasbihTotal || 0))),
  }
}

export async function pullUserCloudState(user: User): Promise<boolean> {
  const uid = user.uid
  const userPath = `users/${uid}`
  const userRef = doc(db, 'users', uid)
  const cache = getOrCreateCache(uid)

  let profileSnap
  try {
    profileSnap = await getDoc(userRef)
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath)
  }

  if (!profileSnap.exists()) {
    cache.profileExists = false
    cache.profileJson = null
    return false
  }

  cache.profileExists = true
  const profile = profileSnap.data()

  // Bounded one-time reads for subcollections aligned with allow list: resource.data.ownerId == request.auth.uid
  const journalPath = `users/${uid}/journal`
  const childrenPath = `users/${uid}/children`
  const prayerLogsPath = `users/${uid}/prayerLogs`
  const checklistsPath = `users/${uid}/ibadahChecklists`
  const wakafPath = `users/${uid}/wakafPledges`
  const iqraRecordsPath = `users/${uid}/iqraRecords`

  const [
    journalSnap,
    childrenSnap,
    prayerLogsSnap,
    checklistsSnap,
    wakafSnap,
    iqraRecordsSnap,
  ] = await Promise.all([
    getDocs(query(collection(db, 'users', uid, 'journal'), where('ownerId', '==', uid), limit(50))).catch((error) =>
      handleFirestoreError(error, OperationType.LIST, journalPath)
    ),
    getDocs(query(collection(db, 'users', uid, 'children'), where('ownerId', '==', uid), limit(20))).catch((error) =>
      handleFirestoreError(error, OperationType.LIST, childrenPath)
    ),
    getDocs(query(collection(db, 'users', uid, 'prayerLogs'), where('ownerId', '==', uid), limit(31))).catch((error) =>
      handleFirestoreError(error, OperationType.LIST, prayerLogsPath)
    ),
    getDocs(query(collection(db, 'users', uid, 'ibadahChecklists'), where('ownerId', '==', uid), limit(31))).catch((error) =>
      handleFirestoreError(error, OperationType.LIST, checklistsPath)
    ),
    getDocs(query(collection(db, 'users', uid, 'wakafPledges'), where('ownerId', '==', uid), limit(30))).catch((error) =>
      handleFirestoreError(error, OperationType.LIST, wakafPath)
    ),
    getDocs(query(collection(db, 'users', uid, 'iqraRecords'), where('ownerId', '==', uid), limit(40))).catch((error) =>
      handleFirestoreError(error, OperationType.LIST, iqraRecordsPath)
    ),
  ])

  const cloudJournal: TadabburEntry[] = journalSnap.docs.map((d) => {
    const data = d.data()
    cache.journalIds.add(d.id)
    return {
      id: d.id,
      date: typeof data.date === 'string' ? data.date : '',
      verseRef: typeof data.verseRef === 'string' && data.verseRef ? data.verseRef : undefined,
      note: typeof data.note === 'string' ? data.note : '',
    }
  })

  const cloudChildren: ChildProfile[] = childrenSnap.docs.map((d) => {
    const data = d.data()
    const cleanChild = {
      id: d.id,
      name: typeof data.name === 'string' ? data.name : 'Anak',
      age: typeof data.age === 'number' ? data.age : 7,
      iqraBook: typeof data.iqraBook === 'number' ? data.iqraBook : 1,
      completedPages: Array.isArray(data.completedPages)
        ? data.completedPages.filter((p): p is string => typeof p === 'string')
        : [],
    }
    cache.children.set(
      d.id,
      JSON.stringify({
        name: cleanChild.name,
        age: cleanChild.age,
        iqraBook: cleanChild.iqraBook,
        completedPages: cleanChild.completedPages,
      })
    )
    return cleanChild
  })

  const cloudPrayerLogs: Record<string, Partial<Record<PrayerKey, boolean>>> = {}
  for (const d of prayerLogsSnap.docs) {
    const data = d.data()
    if (VALID_DATE_KEY_REGEX.test(d.id)) {
      const fields = {
        subuh: Boolean(data.subuh),
        zohor: Boolean(data.zohor),
        asar: Boolean(data.asar),
        maghrib: Boolean(data.maghrib),
        isyak: Boolean(data.isyak),
      }
      cloudPrayerLogs[d.id] = fields
      cache.prayerLogs.set(d.id, JSON.stringify(fields))
    }
  }

  const cloudChecklists: Record<string, string[]> = {}
  for (const d of checklistsSnap.docs) {
    const data = d.data()
    if (VALID_DATE_KEY_REGEX.test(d.id) && Array.isArray(data.items)) {
      const items = sanitizeChecklistItems(data.items)
      cloudChecklists[d.id] = items
      cache.ibadahChecklists.set(d.id, JSON.stringify(items))
    }
  }

  const cloudWakaf: WakafPledgeRecord[] = wakafSnap.docs.map((d) => {
    const data = d.data()
    const cat =
      data.category === 'wakaf-quran' ||
      data.category === 'wakaf-tunai' ||
      data.category === 'fidyah' ||
      data.category === 'infak-masjid'
        ? data.category
        : 'wakaf-quran'
    const ded =
      data.dedicationType === 'diri' ||
      data.dedicationType === 'arwah' ||
      data.dedicationType === 'keluarga'
        ? data.dedicationType
        : 'diri'
    const st = data.status === 'disalurkan' ? 'disalurkan' : 'dirancang'
    const note = typeof data.note === 'string' ? data.note : ''
    cache.wakaf.set(d.id, { status: st, note })
    return {
      id: d.id,
      category: cat,
      packageId: typeof data.packageId === 'string' ? data.packageId : 'wakaf-sejuta-quran',
      title: typeof data.title === 'string' ? data.title : 'Wakaf Al-Quran',
      quantity: typeof data.quantity === 'number' ? data.quantity : 1,
      amountRm: typeof data.amountRm === 'number' ? data.amountRm : 38,
      dedicationType: ded,
      dedicatedTo: typeof data.dedicatedTo === 'string' ? data.dedicatedTo : '',
      organization: typeof data.organization === 'string' ? data.organization : 'Yayasan Waqaf Malaysia',
      status: st,
      date: typeof data.date === 'string' ? data.date : '',
      note: note || undefined,
    }
  })

  const cloudIqraRecords: IqraProgressRecord[] = iqraRecordsSnap.docs.map((d) => {
    const data = d.data()
    cache.iqraRecordIds.add(d.id)
    const st =
      data.status === 'ulang' || data.status === 'lulus-ebta' ? data.status : 'lancar'
    return {
      id: d.id,
      profileId: typeof data.profileId === 'string' && data.profileId ? data.profileId : 'utama',
      profileName: typeof data.profileName === 'string' && data.profileName ? data.profileName : 'Profil Utama',
      book: typeof data.book === 'number' ? Math.max(1, Math.min(6, Math.round(data.book))) : 1,
      page: typeof data.page === 'number' ? Math.max(1, Math.min(32, Math.round(data.page))) : 1,
      status: st,
      stuckCount: typeof data.stuckCount === 'number' ? Math.max(0, Math.min(64, Math.round(data.stuckCount))) : 0,
      note: typeof data.note === 'string' ? data.note : '',
      date: typeof data.date === 'string' && data.date ? data.date : 'Hari Ini',
    }
  })

  const cloudEbtaBooks = cloudIqraRecords
    .filter((r) => r.status === 'lulus-ebta')
    .map((r) => r.book)

  const current = useQuranPulseStore.getState()

  // Merge daily ibadah checklist logs (union per dateKey so offline progress is never lost)
  const mergedChecklists: Record<string, string[]> = { ...current.ibadahChecklistLogs }
  for (const [dateKey, items] of Object.entries(cloudChecklists)) {
    const localItems = mergedChecklists[dateKey] || []
    mergedChecklists[dateKey] = sanitizeChecklistItems([...localItems, ...items])
  }

  useQuranPulseStore.setState({
    userName: typeof profile.displayName === 'string' ? profile.displayName : current.userName,
    prayerZone: typeof profile.prayerZone === 'string' ? profile.prayerZone : current.prayerZone,
    selectedZone: typeof profile.prayerZone === 'string' ? profile.prayerZone : current.selectedZone,
    appTheme: sanitizeTheme(typeof profile.appTheme === 'string' ? profile.appTheme : current.appTheme),
    xp: typeof profile.xp === 'number' ? Math.max(profile.xp, current.xp) : current.xp,
    level: typeof profile.level === 'number' ? Math.max(profile.level, current.level) : current.level,
    streak: typeof profile.streak === 'number' ? Math.max(profile.streak, current.streak) : current.streak,
    lastReadSurah: typeof profile.lastReadSurah === 'number' && profile.lastReadSurah > 0 ? profile.lastReadSurah : current.lastReadSurah,
    lastReadVerse: typeof profile.lastReadVerse === 'number' && profile.lastReadVerse > 0 ? profile.lastReadVerse : current.lastReadVerse,
    khatamTargetDays: typeof profile.khatamTargetDays === 'number' ? profile.khatamTargetDays : current.khatamTargetDays,
    khatamPages: Array.isArray(profile.khatamPages)
      ? Array.from(new Set([...current.khatamPages, ...profile.khatamPages.filter((n): n is number => typeof n === 'number')])).slice(0, 604)
      : current.khatamPages,
    masteredVocabIds: Array.isArray(profile.masteredVocabIds)
      ? Array.from(new Set([...current.masteredVocabIds, ...profile.masteredVocabIds.filter((v): v is string => typeof v === 'string')])).slice(0, 100)
      : current.masteredVocabIds,
    iqraCompletedPages: Array.isArray(profile.iqraCompletedPages)
      ? Array.from(new Set([...current.iqraCompletedPages, ...profile.iqraCompletedPages.filter((p): p is string => typeof p === 'string')])).slice(0, 192)
      : current.iqraCompletedPages,
    menstruationPause: typeof profile.menstruationPause === 'boolean' ? profile.menstruationPause : current.menstruationPause,
    qadaFastingOwed: typeof profile.qadaFastingOwed === 'number' ? profile.qadaFastingOwed : current.qadaFastingOwed,
    qadaFastingDone: typeof profile.qadaFastingDone === 'number' ? profile.qadaFastingDone : current.qadaFastingDone,
    tasbihTotal: typeof profile.tasbihTotal === 'number' ? Math.max(profile.tasbihTotal, current.tasbihTotal) : current.tasbihTotal,
    tadabburJournal: cloudJournal.length > 0 ? cloudJournal : current.tadabburJournal,
    childProfiles: cloudChildren.length > 0 ? cloudChildren : current.childProfiles,
    prayerLogs: { ...current.prayerLogs, ...cloudPrayerLogs },
    ibadahChecklistLogs: mergedChecklists,
    wakafPledges: cloudWakaf.length > 0 ? cloudWakaf : current.wakafPledges,
    iqraProgressRecords: cloudIqraRecords.length > 0 ? cloudIqraRecords : current.iqraProgressRecords,
    iqraEbtaPassed: Array.from(new Set([...current.iqraEbtaPassed, ...cloudEbtaBooks])).sort((a, b) => a - b),
  })

  // Record exact synced profile snapshot so subsequent unchanged syncs skip redundant writes
  cache.profileJson = JSON.stringify(buildProfilePayload(uid, user.displayName || 'Pengguna'))

  return true
}

export async function pushUserCloudState(user: User): Promise<void> {
  const uid = user.uid
  const userPath = `users/${uid}`
  const userRef = doc(db, 'users', uid)
  const cache = getOrCreateCache(uid)
  const payload = buildProfilePayload(uid, user.displayName || 'Pengguna')
  const payloadJson = JSON.stringify(payload)

  // 1. Root profile doc — skip write if unchanged; avoid getDoc if we already know it exists
  if (!cache.profileExists || cache.profileJson !== payloadJson) {
    let existsAlready = cache.profileExists
    if (!existsAlready) {
      try {
        const snap = await getDoc(userRef)
        existsAlready = snap.exists()
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, userPath)
      }
    }

    try {
      if (!existsAlready) {
        await setDoc(userRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      } else {
        const { ownerId: _ignoredOwner, ...updatableFields } = payload
        void _ignoredOwner
        await updateDoc(userRef, {
          ...updatableFields,
          updatedAt: serverTimestamp(),
        })
      }
      cache.profileExists = true
      cache.profileJson = payloadJson
    } catch (error) {
      handleFirestoreError(error, existsAlready ? OperationType.UPDATE : OperationType.CREATE, userPath)
    }
  }

  const state = useQuranPulseStore.getState()

  // 2. Sync only new Tadabbur journal entries (skip IDs already synced in cache)
  for (const entry of state.tadabburJournal.slice(0, 15)) {
    const entryId = sanitizeId(entry.id)
    if (cache.journalIds.has(entryId)) continue
    const note = (entry.note || '').trim().slice(0, 2000)
    if (!note) continue

    const entryPath = `users/${uid}/journal/${entryId}`
    const entryRef = doc(db, 'users', uid, 'journal', entryId)
    try {
      const snap = await getDoc(entryRef)
      if (!snap.exists()) {
        await setDoc(entryRef, {
          ownerId: uid,
          date: (entry.date || 'Hari Ini').slice(0, 40),
          verseRef: (entry.verseRef || '').slice(0, 120),
          note,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      }
      cache.journalIds.add(entryId)
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, entryPath)
    }
  }

  // 3. Sync only changed child profiles (up to 10)
  for (const child of state.childProfiles.slice(0, 10)) {
    const childId = sanitizeId(child.id)
    const cleanName = (child.name || 'Anak').trim().slice(0, 60) || 'Anak'
    const cleanAge = Math.max(3, Math.min(18, Math.round(child.age || 7)))
    const cleanBook = Math.max(1, Math.min(6, Math.round(child.iqraBook || 1)))
    const cleanPages = child.completedPages
      .filter((p) => typeof p === 'string' && p.length > 0)
      .slice(0, 192)
    const serialized = JSON.stringify({
      name: cleanName,
      age: cleanAge,
      iqraBook: cleanBook,
      completedPages: cleanPages,
    })
    if (cache.children.get(childId) === serialized) continue

    const childPath = `users/${uid}/children/${childId}`
    const childRef = doc(db, 'users', uid, 'children', childId)
    try {
      if (cache.children.has(childId)) {
        await updateDoc(childRef, {
          name: cleanName,
          age: cleanAge,
          iqraBook: cleanBook,
          completedPages: cleanPages,
          updatedAt: serverTimestamp(),
        })
      } else {
        const snap = await getDoc(childRef)
        if (!snap.exists()) {
          await setDoc(childRef, {
            ownerId: uid,
            name: cleanName,
            age: cleanAge,
            iqraBook: cleanBook,
            completedPages: cleanPages,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        } else {
          await updateDoc(childRef, {
            name: cleanName,
            age: cleanAge,
            iqraBook: cleanBook,
            completedPages: cleanPages,
            updatedAt: serverTimestamp(),
          })
        }
      }
      cache.children.set(childId, serialized)
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, childPath)
    }
  }

  // 4. Sync only changed prayer logs (latest 7 days)
  const dateKeys = Object.keys(state.prayerLogs)
    .filter((k) => VALID_DATE_KEY_REGEX.test(k))
    .sort()
    .slice(-7)

  for (const dateKey of dateKeys) {
    const log = state.prayerLogs[dateKey] || {}
    const fields = {
      subuh: Boolean(log.subuh),
      zohor: Boolean(log.zohor),
      asar: Boolean(log.asar),
      maghrib: Boolean(log.maghrib),
      isyak: Boolean(log.isyak),
    }
    const serialized = JSON.stringify(fields)
    if (cache.prayerLogs.get(dateKey) === serialized) continue

    const logPath = `users/${uid}/prayerLogs/${dateKey}`
    const logRef = doc(db, 'users', uid, 'prayerLogs', dateKey)
    try {
      if (cache.prayerLogs.has(dateKey)) {
        await updateDoc(logRef, {
          ...fields,
          updatedAt: serverTimestamp(),
        })
      } else {
        const snap = await getDoc(logRef)
        if (!snap.exists()) {
          await setDoc(logRef, {
            ownerId: uid,
            dateKey,
            ...fields,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        } else {
          await updateDoc(logRef, {
            ...fields,
            updatedAt: serverTimestamp(),
          })
        }
      }
      cache.prayerLogs.set(dateKey, serialized)
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, logPath)
    }
  }

  // 5. Sync only changed daily Senarai Semak Ibadah Harian logs (latest 7 days)
  const checklistKeys = Object.keys(state.ibadahChecklistLogs)
    .filter((k) => VALID_DATE_KEY_REGEX.test(k))
    .sort()
    .slice(-7)

  for (const dateKey of checklistKeys) {
    const items = sanitizeChecklistItems(state.ibadahChecklistLogs[dateKey] || [])
    const serialized = JSON.stringify(items)
    if (cache.ibadahChecklists.get(dateKey) === serialized) continue

    const checklistPath = `users/${uid}/ibadahChecklists/${dateKey}`
    const checklistRef = doc(db, 'users', uid, 'ibadahChecklists', dateKey)
    try {
      if (cache.ibadahChecklists.has(dateKey)) {
        await updateDoc(checklistRef, {
          items,
          updatedAt: serverTimestamp(),
        })
      } else {
        const snap = await getDoc(checklistRef)
        if (!snap.exists()) {
          await setDoc(checklistRef, {
            ownerId: uid,
            dateKey,
            items,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        } else {
          await updateDoc(checklistRef, {
            items,
            updatedAt: serverTimestamp(),
          })
        }
      }
      cache.ibadahChecklists.set(dateKey, serialized)
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, checklistPath)
    }
  }

  // 6. Sync only new or updated Wakaf/Infak/Fidyah pledges (latest 25)
  for (const pledge of state.wakafPledges.slice(0, 25)) {
    const pledgeId = sanitizeId(pledge.id)
    const cleanNote = (pledge.note || '').trim().slice(0, 300)
    const cleanStatus = pledge.status === 'disalurkan' ? 'disalurkan' : 'dirancang'
    const cached = cache.wakaf.get(pledgeId)
    if (cached && (cached.status === 'disalurkan' || (cached.status === cleanStatus && cached.note === cleanNote))) {
      continue
    }

    const pledgePath = `users/${uid}/wakafPledges/${pledgeId}`
    const pledgeRef = doc(db, 'users', uid, 'wakafPledges', pledgeId)
    const cleanTitle = (pledge.title || 'Wakaf Al-Quran').trim().slice(0, 120) || 'Wakaf Al-Quran'
    const cleanOrg = (pledge.organization || 'Yayasan Waqaf Malaysia').trim().slice(0, 100) || 'Yayasan Waqaf Malaysia'
    const cleanPackageId = (pledge.packageId || 'wakaf-sejuta-quran').trim().slice(0, 64) || 'wakaf-sejuta-quran'
    const cleanQty = Math.max(1, Math.min(1000, Math.round(pledge.quantity || 1)))
    const cleanAmount = Math.max(1, Math.min(1000000, Math.round((pledge.amountRm || 1) * 100) / 100))
    const cleanDedicatedTo = (pledge.dedicatedTo || '').trim().slice(0, 80)
    const cleanDate = (pledge.date || 'Hari Ini').trim().slice(0, 40) || 'Hari Ini'

    try {
      if (cached) {
        await updateDoc(pledgeRef, {
          status: cleanStatus,
          note: cleanNote,
          updatedAt: serverTimestamp(),
        })
      } else {
        const snap = await getDoc(pledgeRef)
        if (!snap.exists()) {
          await setDoc(pledgeRef, {
            ownerId: uid,
            category: pledge.category,
            packageId: cleanPackageId,
            title: cleanTitle,
            quantity: cleanQty,
            amountRm: cleanAmount,
            dedicationType: pledge.dedicationType,
            dedicatedTo: cleanDedicatedTo,
            organization: cleanOrg,
            status: cleanStatus,
            date: cleanDate,
            note: cleanNote,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        } else if (snap.data()?.status !== 'disalurkan' && (snap.data()?.status !== cleanStatus || snap.data()?.note !== cleanNote)) {
          await updateDoc(pledgeRef, {
            status: cleanStatus,
            note: cleanNote,
            updatedAt: serverTimestamp(),
          })
        }
      }
      cache.wakaf.set(pledgeId, { status: cleanStatus, note: cleanNote })
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, pledgePath)
    }
  }

  // 7. Sync only new Iqra Kad Kemajuan records (latest 25)
  for (const rec of state.iqraProgressRecords.slice(0, 25)) {
    const recId = sanitizeId(rec.id)
    if (cache.iqraRecordIds.has(recId)) continue

    const recPath = `users/${uid}/iqraRecords/${recId}`
    const recRef = doc(db, 'users', uid, 'iqraRecords', recId)
    const cleanProfileId = sanitizeId(rec.profileId || 'utama').slice(0, 64) || 'utama'
    const cleanProfileName = (rec.profileName || 'Profil Utama').trim().slice(0, 60) || 'Profil Utama'
    const cleanBook = Math.max(1, Math.min(6, Math.round(rec.book || 1)))
    const cleanPage = Math.max(1, Math.min(32, Math.round(rec.page || 1)))
    const cleanStatus = rec.status === 'ulang' || rec.status === 'lulus-ebta' ? rec.status : 'lancar'
    const cleanStuck = Math.max(0, Math.min(64, Math.round(rec.stuckCount || 0)))
    const cleanNote = (rec.note || '').trim().slice(0, 200)
    const cleanDate = (rec.date || 'Hari Ini').trim().slice(0, 40) || 'Hari Ini'

    try {
      const snap = await getDoc(recRef)
      if (!snap.exists()) {
        await setDoc(recRef, {
          ownerId: uid,
          profileId: cleanProfileId,
          profileName: cleanProfileName,
          book: cleanBook,
          page: cleanPage,
          status: cleanStatus,
          stuckCount: cleanStuck,
          note: cleanNote,
          date: cleanDate,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      }
      cache.iqraRecordIds.add(recId)
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, recPath)
    }
  }
}
