'use client'

import dynamic from 'next/dynamic'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { IbadahHeader } from './ibadah/IbadahHeader'
import { IbadahHubView } from './ibadah/IbadahHubView'

function SubViewSkeleton() {
  return (
    <div className="flex-1 px-4 py-5 space-y-3" aria-busy="true">
      <div className="qp-skeleton h-28 w-full rounded-2xl" />
      <div className="qp-skeleton h-24 w-full rounded-2xl" />
    </div>
  )
}

const PrayerTimesView = dynamic(() => import('./ibadah/PrayerTimesView').then((m) => m.PrayerTimesView), { ssr: false, loading: () => <SubViewSkeleton /> })
const TahlilView = dynamic(() => import('./ibadah/TahlilView').then((m) => m.TahlilView), { ssr: false, loading: () => <SubViewSkeleton /> })
const MusafirView = dynamic(() => import('./ibadah/MusafirView').then((m) => m.MusafirView), { ssr: false, loading: () => <SubViewSkeleton /> })
const QadhaPuasaView = dynamic(() => import('./ibadah/QadhaPuasaView').then((m) => m.QadhaPuasaView), { ssr: false, loading: () => <SubViewSkeleton /> })
const IbadahTrackerView = dynamic(() => import('./ibadah/IbadahTrackerView').then((m) => m.IbadahTrackerView), { ssr: false, loading: () => <SubViewSkeleton /> })
const AmalanMalaysiaView = dynamic(() => import('./ibadah/AmalanMalaysiaView').then((m) => m.AmalanMalaysiaView), { ssr: false, loading: () => <SubViewSkeleton /> })
const WakafView = dynamic(() => import('./ibadah/WakafView').then((m) => m.WakafView), { ssr: false, loading: () => <SubViewSkeleton /> })
const QiblaView = dynamic(() => import('./ibadah/QiblaView').then((m) => m.QiblaView), { ssr: false, loading: () => <SubViewSkeleton /> })
const TasbihView = dynamic(() => import('./ibadah/TasbihView').then((m) => m.TasbihView), { ssr: false, loading: () => <SubViewSkeleton /> })
const KalendarView = dynamic(() => import('./ibadah/KalendarView').then((m) => m.KalendarView), { ssr: false, loading: () => <SubViewSkeleton /> })
const HadithView = dynamic(() => import('./ibadah/HadithView').then((m) => m.HadithView), { ssr: false, loading: () => <SubViewSkeleton /> })
const KhutbahView = dynamic(() => import('./ibadah/KhutbahView').then((m) => m.KhutbahView), { ssr: false, loading: () => <SubViewSkeleton /> })

export function IbadahTab() {
  const activeView = useQuranPulseStore((s) => s.ibadahView)
  const setActiveView = useQuranPulseStore((s) => s.setIbadahView)

  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
      <IbadahHeader activeView={activeView} onViewChange={setActiveView} />

      {activeView === 'hub' && <IbadahHubView onSelectTool={setActiveView} />}
      {activeView === 'prayer' && <PrayerTimesView />}
      {activeView === 'tahlil' && <TahlilView />}
      {activeView === 'musafir' && <MusafirView />}
      {activeView === 'qadha' && <QadhaPuasaView />}
      {activeView === 'tracker' && <IbadahTrackerView />}
      {activeView === 'amalan' && <AmalanMalaysiaView />}
      {activeView === 'wakaf' && <WakafView />}
      {activeView === 'qibla' && <QiblaView />}
      {activeView === 'tasbih' && <TasbihView />}
      {activeView === 'kalendar' && <KalendarView />}
      {activeView === 'hadith' && <HadithView />}
      {activeView === 'khutbah' && <KhutbahView />}
    </div>
  )
}
