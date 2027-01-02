'use client'

import { useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { Users, User, Plus, BookOpen, ChevronDown, ChevronUp, Award } from 'lucide-react'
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
      className="rounded-2xl px-3.5 py-2.5 mb-3 transition-colors"
      style={{
        background: 'var(--qp-surface)',
        border: activeChild
          ? '1px solid var(--qp-gold-border)'
          : '1px solid var(--qp-border)',
      }}
    >
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left"
        aria-expanded={expanded}
        aria-label="Buka atau tutup Mod Keluarga"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: activeChild ? 'var(--qp-gold-bg)' : 'var(--qp-surface-2)',
              color: activeChild ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
            }}
          >
            <Users className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate" style={{ color: 'var(--qp-ink)' }}>
              {activeChild ? `Profil Anak: ${activeChild.name} (${activeChild.age} thn)` : 'Mod Keluarga & Laporan Ibu Bapa'}
            </div>
            <div className="text-[11px] truncate" style={{ color: 'var(--qp-ink-muted)' }}>
              {activeChild
                ? `Iqra' ${activeChild.iqraBook} · ${activeChild.completedPages.length} muka surat selesai`
                : childProfiles.length > 0
                  ? `${childProfiles.length} profil anak disimpan`
                  : 'Tambah profil anak & pantau kemajuan'}
            </div>
          </div>
        </div>

        <span
          className="h-8 w-8 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: 'var(--qp-surface-2)', color: 'var(--qp-ink-secondary)' }}
        >
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {expanded && (
        <div className="mt-3 pt-3 space-y-3" style={{ borderTop: '1px solid var(--qp-border)' }}>
          {/* Profile Switcher Pills */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveChildId(null)}
              className="min-h-[36px] px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1.5"
              style={{
                background: activeChildId === null ? 'var(--qp-gold-bg)' : 'var(--qp-surface-2)',
                color: activeChildId === null ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                border: `1px solid ${activeChildId === null ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
              }}
            >
              <User className="h-3.5 w-3.5" />
              Profil Utama
            </button>
            {childProfiles.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => setActiveChildId(child.id)}
                className="min-h-[36px] px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1.5"
                style={{
                  background: activeChildId === child.id ? 'var(--qp-gold-bg)' : 'var(--qp-surface-2)',
                  color: activeChildId === child.id ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                  border: `1px solid ${activeChildId === child.id ? 'var(--qp-gold-border)' : 'var(--qp-border)'}`,
                }}
              >
                <User className="h-3.5 w-3.5" />
                {child.name} ({child.age}t)
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="min-h-[36px] px-3 rounded-xl text-xs font-medium inline-flex items-center gap-1.5"
              style={{ background: 'var(--qp-emerald-bg)', color: 'var(--qp-emerald)', border: '1px solid var(--qp-emerald-border)' }}
            >
              <Plus className="h-3.5 w-3.5" /> Tambah Anak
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
                className="flex-1 min-w-[140px] min-h-[40px] rounded-xl px-3 text-xs outline-none"
                style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)', color: 'var(--qp-ink)' }}
              />
              <input
                type="number"
                min={3}
                max={18}
                value={childAge}
                onChange={(e) => setChildAge(e.target.value)}
                aria-label="Umur anak"
                className="w-16 min-h-[40px] rounded-xl px-2.5 text-xs outline-none text-center tabular-nums"
                style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)', color: 'var(--qp-ink)' }}
              />
              <button
                type="submit"
                className="min-h-[40px] px-4 rounded-xl text-xs font-semibold"
                style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
              >
                Simpan
              </button>
            </form>
          )}

          {/* Parent Summary Report */}
          {childProfiles.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-semibold flex items-center gap-1.5" style={{ color: 'var(--qp-gold)' }}>
                <Award className="h-3.5 w-3.5" /> Laporan Ringkas Ibu Bapa
              </div>
              {childProfiles.map((child) => {
                const pct = Math.min(100, Math.round((child.completedPages.length / 192) * 100))
                return (
                  <div
                    key={child.id}
                    className="rounded-xl p-3 flex items-center justify-between gap-3"
                    style={{ background: 'var(--qp-surface-2)', border: '1px solid var(--qp-border)' }}
                  >
                    <div className="flex-1">
                      <div className="flex justify-between text-xs font-medium mb-1.5" style={{ color: 'var(--qp-ink)' }}>
                        <span>{child.name} · Iqra&apos; {child.iqraBook}</span>
                        <span className="tabular-nums" style={{ color: 'var(--qp-emerald)' }}>{child.completedPages.length}/192 ms</span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-surface)' }}>
                        <div className="h-full rounded-full" style={{ width: `${Math.max(4, pct)}%`, background: 'var(--qp-emerald)' }} />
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
