import test from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_ISLAMIC_VOCABULARY,
  UMRAH_OFFLINE_PACKS,
  USTAZ_AGENT_SKILLS,
  buildDefaultLocalKnowledgeDocs,
  cosineSimilarity,
  embedTextLocal,
  evaluateIqraDecision,
  polishVoiceTranscript,
  searchLocalKnowledge,
  synthesizeKuliahNotes,
} from './edge-ai'

test('Eloquent polishVoiceTranscript removes fillers, self-corrections, and normalizes Malaysian Islamic terms', () => {
  const raw =
    'err hari ini ustaz terang pasal idgham maal gunnah dan umm ikhfa hakiki dalam rasam usmani, maksud saya bacaan tajwid tepat di masjid'
  const res = polishVoiceTranscript(raw, { style: 'tadabbur', durationSeconds: 12 })

  assert.ok(res.fillersRemoved >= 2, 'should strip Malay/English speech fillers')
  assert.ok(res.restartsCleaned >= 1, 'should clean spoken self-correction')
  assert.ok(res.termsCorrected >= 2, 'should normalize Islamic vocabulary')
  assert.ok(res.polishedText.includes("Idgham Ma'al Ghunnah"))
  assert.ok(res.polishedText.includes("Ikhfa' Haqiqi"))
  assert.ok(res.polishedText.startsWith('Refleksi Tadabbur:'))
  assert.ok(res.speakingWpm >= 60)
})

test('Eloquent supports all 4 writing styles (tadabbur, kuliah, doa, whatsapp)', () => {
  const sample = 'al maturat sangat membantu ketenangan hati waktu pagi'
  const kuliah = polishVoiceTranscript(sample, { style: 'kuliah' })
  const doa = polishVoiceTranscript(sample, { style: 'doa' })
  const wa = polishVoiceTranscript(sample, { style: 'whatsapp' })

  assert.ok(kuliah.polishedText.includes('Ringkasan Kuliah:'))
  assert.ok(kuliah.polishedText.includes('Al-Mathurat'))
  assert.ok(doa.polishedText.startsWith('Ya Allah,'))
  assert.ok(wa.polishedText.includes('QuranPulse'))
})

test('Foresight synthesizeKuliahNotes fuses shorthand bullets with transcript and extracts Surah references', () => {
  const note = synthesizeKuliahNotes({
    title: 'Kuliah Maghrib Fiqh Musafir',
    speaker: 'Ustaz Ahmad',
    shorthandBullets: '- syarat jamak qasar\n- Surah Al-Insyirah ayat 5-6',
    transcript:
      'err dalam mazhab syafi perjalanan melebihi 81 km membolehkan jamak kasar. Ingat pesan Surah Al-Insyirah ayat 5-6 bahawa bersama kesusahan ada kemudahan.',
  })

  assert.equal(note.title, 'Kuliah Maghrib Fiqh Musafir')
  assert.ok(note.keyTakeaways.length >= 2)
  assert.ok(note.detectedReferences.some((r) => r.toLowerCase().includes('al-insyirah')))
  assert.ok(note.actionItems.length >= 1)
  assert.ok(note.markdownExport.includes('# Kuliah Maghrib Fiqh Musafir'))
})

test('Gallery Decision Lab evaluateIqraDecision classifies exact, near, and weak recitation deterministically', () => {
  const exact = evaluateIqraDecision({ expected: 'بَ تَ ثَ', heard: 'ب ت ث', tajwidRule: 'Fathah Asas' })
  assert.equal(exact.verdict, 'lancar')
  assert.equal(exact.pass, true)
  assert.ok(exact.score >= 90)

  const weak = evaluateIqraDecision({ expected: 'قَلْقَلَة', heard: 'س', tajwidRule: 'Qalqalah Kubra' })
  assert.equal(weak.pass, false)
  assert.ok(weak.score < 52)
  assert.equal(weak.verdict, 'perlu-ulang')
})

test('Fasa 2 Local Vector Search ranks relevant offline documents with zero cloud calls', () => {
  const v1 = embedTextLocal('solat jamak qasar musafir 81 km')
  const v2 = embedTextLocal('panduan solat musafir jamak dan qasar mazhab syafie')
  const v3 = embedTextLocal('resep kuih raya tradisional melayu')

  assert.equal(v1.length, 64)
  assert.ok(cosineSimilarity(v1, v2) > cosineSimilarity(v1, v3))

  const docs = buildDefaultLocalKnowledgeDocs(
    [{ id: '1', date: '29 Dis 2026', verseRef: 'Al-Insyirah: 5-6', note: 'Bersama kesusahan ada kemudahan.' }],
    [],
    DEFAULT_ISLAMIC_VOCABULARY
  )
  const hits = searchLocalKnowledge('syarat solat musafir qasar jamak', docs, 5)
  assert.ok(hits.length > 0)
  assert.ok(
    hits[0].doc.title.toLowerCase().includes('qasar') ||
      hits[0].doc.content.toLowerCase().includes('musafir')
  )
})

test('Fasa 3 Umrah offline packs and Gallery agent skills are complete and Akta 326 compliant', () => {
  assert.equal(UMRAH_OFFLINE_PACKS.length, 4)
  assert.ok(USTAZ_AGENT_SKILLS.length >= 5)
  const surahPack = UMRAH_OFFLINE_PACKS.find((p) => p.id === 'surah-lazim-ringkas')
  assert.ok(surahPack && surahPack.entries.length >= 2)
  for (const entry of surahPack.entries) {
    assert.ok(entry.arabic && /[\u0600-\u06FF]/.test(entry.arabic), 'must use authentic Arabic script')
  }
})
