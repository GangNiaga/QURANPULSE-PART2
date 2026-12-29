// Compatibility bridge exporting authentic 192-page Buku Iqra' 1–6 data
// for legacy consumers (IqraGeniusView, SebutView, etc.)
import {
  ALL_IQRA_BOOK_PAGES,
  TAJWID_STYLES,
  type IqraBookPage,
} from '@/lib/iqra-book-data'

export interface IqraPageItem {
  display: string
  transliteration?: string
  audioText?: string
  rule?: string
  color?: string
  harakatType?: 'fathah' | 'kasrah' | 'dhammah' | 'sukun' | 'shaddah' | 'tanwin-fath' | 'tanwin-kasr' | 'tanwin-dham'
}

export interface IqraPageData {
  book: number
  page: number
  title: string
  titleMs: string
  type: 'letters' | 'harakat' | 'words' | 'rules' | 'verses' | 'practice' | 'review'
  instruction: string
  items: IqraPageItem[]
  ruleFocus?: string
}

function mapPageType(kind: IqraBookPage['pageType']): IqraPageData['type'] {
  if (kind === 'letters' || kind === 'reference') return 'letters'
  if (kind === 'harakat') return 'harakat'
  if (kind === 'connected') return 'words'
  if (kind === 'verses') return 'verses'
  if (kind === 'evaluasi') return 'review'
  return 'rules'
}

const ALL_PAGES: IqraPageData[] = ALL_IQRA_BOOK_PAGES.map((p) => ({
  book: p.book,
  page: p.page,
  title: p.titleMs,
  titleMs: p.titleMs,
  type: mapPageType(p.pageType),
  instruction: p.teacherNote,
  ruleFocus: p.ruleFocus,
  items: p.rows.flat().map((cell) => ({
    display: cell.arabic,
    transliteration: cell.rumi,
    audioText: cell.audioText,
    rule: cell.tajwidLabel,
    color: cell.tajwid ? TAJWID_STYLES[cell.tajwid].darkInk : undefined,
  })),
}))

export const IQRA_PAGE_CONTENT: Record<string, IqraPageData> = Object.fromEntries(
  ALL_PAGES.map((p) => [`${p.book}-${p.page}`, p])
)

export function getIqraPage(book: number, page: number): IqraPageData | undefined {
  return IQRA_PAGE_CONTENT[`${book}-${page}`]
}

export function getIqraBookPages(book: number): IqraPageData[] {
  return ALL_PAGES.filter((p) => p.book === book)
}

export function getTotalPages(): number {
  return ALL_PAGES.length
}
