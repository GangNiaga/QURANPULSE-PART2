'use client'

import { useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { Users, Plus, BookOpen, ChevronDown, ChevronUp, Award } from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

export function IqraFamilyPanel() {
  const {
    childProfiles,
    activeChildId,
    addChildProfile,
    setActiveChildId,
    setQuranInitialMode,
    setActiveTab,
  } = useQuranPulseStore(
    useShallow((s) => ({
      childProfiles: s.childProfiles,
      activeChildId: s.activeChildId,
      addChildProfile: s.addChildProfile,
      setActiveChildId: s.setActiveChildId,
      setQuranInitialMode: s.setQuranInitialMode,
      setActiveTab: s.setActiveTab,
    }))
  )

  const [expanded, setExpanded] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)
  const [childName, setChildName] = useState('')
  const [childAge, setChildAge] = useState('7')

  const activeChild = childProfiles.find((c) => c.id === activeChildId) || null

  const handleAddChild = (e: React.FormEvent) => {
    e.preventDefault()
    if (!childName.trim()) return
    addChildProfile(childName.trim(), Number(childAge) || 7)
    setChildName('')
    setChildAge('7')
    setShowAddForm(false)
  }

  const openJuzAmmaBridge = () => {
    setQuranInitialMode('juz')
    setActiveTab('quran')
  }

  return (
    <div
      className="rounded-2xl p-3 mb-3"
      style={{
        background: 'linear-gradient(135deg, var(--qp-surface), var(--qp-surface-2))',
        border: '1px solid var(--qp-gold-border)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex items-center gap-2 text-left flex-1"
        >
          <div
            className="h-8 w-8 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'var(--qp-gold-bg)', color: 'var(--qp-gold)' }}
          >
            <Users className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-[var(--qp-ink)]">
              {activeChild ? `Profil Anak: ${activeChild.name} (${activeChild.age} thn)` : 'Mod Keluarga & Laporan Ibu Bapa'}
            </div>
            <div className="text-[10px]" style={{ color: 'var(--qp-ink-secondary)' }}>
              {activeChild
                ? `Iqra ${activeChild.iqraBook} · ${activeChild.completedPages.length} muka surat selesai`
                : childProfiles.length > 0
                  ? `${childProfiles.length} profil anak disimpan — ketik untuk tukar`
                  : 'Tambah profil anak & pantau kemajuan Iqra 1–6'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="p-1.5 rounded-lg"
          style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-gold)' }}
          aria-label="Buka atau tutup Mod Keluarga"
        >
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 space-y-3" style={{ borderTop: '1px solid var(--qp-border)' }}>
          {/* Profile Switcher Pills */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveChildId(null)}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold"
              style={{
                background: activeChildId === null ? 'var(--qp-gold-bg)' : 'var(--qp-surface-2)',
                color: activeChildId === null ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                border: `1px solid ${activeChildId === null ? 'var(--qp-gold-bg)' : 'var(--qp-accent-bg)'}`,
              }}
            >
              Profil Utama
            </button>
            {childProfiles.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => setActiveChildId(child.id)}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold"
                style={{
                  background: activeChildId === child.id ? 'var(--qp-gold-bg)' : 'var(--qp-surface-2)',
                  color: activeChildId === child.id ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                  border: `1px solid ${activeChildId === child.id ? 'var(--qp-gold-bg)' : 'var(--qp-accent-bg)'}`,
                }}
              >
                🧒 {child.name} ({child.age}t)
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1"
              style={{ background: 'var(--qp-emerald-bg)', color: 'var(--qp-emerald)', border: '1px solid var(--qp-emerald-border)' }}
            >
              <Plus className="h-3 w-3" /> Tambah Anak
            </button>
          </div>

          {/* Add Child Form */}
          {showAddForm && (
            <form onSubmit={handleAddChild} className="flex flex-wrap gap-2 items-center">
              <input
                type="text"
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                placeholder="Nama anak (cth: Adam)"
                className="flex-1 min-w-[140px] rounded-xl px-3 py-1.5 text-xs text-[var(--qp-ink)] outline-none"
                style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-accent-border)' }}
              />
              <input
                type="number"
                min={3}
                max={18}
                value={childAge}
                onChange={(e) => setChildAge(e.target.value)}
                className="w-16 rounded-xl px-2.5 py-1.5 text-xs text-[var(--qp-ink)] outline-none text-center"
                style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-accent-border)' }}
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl text-xs font-semibold"
                style={{ background: 'var(--qp-gold)', color: 'var(--qp-surface-solid)' }}
              >
                Simpan
              </button>
            </form>
          )}

          {/* Parent Summary Report */}
          {childProfiles.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold flex items-center gap-1" style={{ color: 'var(--qp-gold)' }}>
                <Award className="h-3 w-3" /> Laporan Ringkas Ibu Bapa
              </div>
              {childProfiles.map((child) => {
                const pct = Math.min(100, Math.round((child.completedPages.length / 192) * 100))
                return (
                  <div
                    key={child.id}
                    className="rounded-xl p-2.5 flex items-center justify-between gap-3"
                    style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}
                  >
                    <div className="flex-1">
                      <div className="flex justify-between text-[11px] font-semibold text-[var(--qp-ink)] mb-1">
                        <span>{child.name} · Iqra {child.iqraBook}</span>
                        <span style={{ color: 'var(--qp-emerald)' }}>{child.completedPages.length}/192 ms</span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-accent-bg)' }}>
                        <div className="h-full rounded-full" style={{ width: `${Math.max(4, pct)}%`, background: 'linear-gradient(90deg, var(--qp-accent), #d4af37)' }} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Iqra 6 -> Juz Amma Bridge */}
          <button
            type="button"
            onClick={openJuzAmmaBridge}
            className="w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
            style={{
              background: 'var(--qp-accent-bg)',
              border: '1px solid var(--qp-gold-border)',
              color: 'var(--qp-gold)',
            }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Tamat Iqra 6? Terus ke Juz Amma (Al-Quran)
          </button>
        </div>
      )}
    </div>
  )
}
