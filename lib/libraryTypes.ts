export const LIBRARIES = ['documents', 'audio', 'books'] as const

export type Library = (typeof LIBRARIES)[number]

export type PdfLibrary = 'documents' | 'books'

export function isLibrary(value: unknown): value is Library {
  return typeof value === 'string' && (LIBRARIES as readonly string[]).includes(value)
}

export function isPdfLibrary(value: unknown): value is PdfLibrary {
  return value === 'documents' || value === 'books'
}

export const LIBRARY_LABELS: Record<Library, string> = {
  documents: 'PDF Documents',
  audio: 'Audio Trainings',
  books: 'PDF Books',
}

export const ALLOWED_CONTENT_TYPES: Record<Library, string[]> = {
  documents: ['application/pdf'],
  audio: ['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/wav', 'audio/x-wav'],
  books: ['application/pdf'],
}

export const ACCEPT_ATTRIBUTE: Record<Library, string> = {
  documents: '.pdf,application/pdf',
  audio: '.mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav',
  books: '.pdf,application/pdf',
}

export const MAX_UPLOAD_BYTES = 500 * 1024 * 1024

/** Top-level Bunny Storage folder for short-lived admin uploads before finalize. */
export const BUNNY_STAGING_FOLDER = 'bunny-staging'

export type BunnyFile = {
  id: string
  title: string
  description: string
  fileType: string
  fileSize: string
  cdnUrl: string
  /** JPG/PNG/WebP cover preview for PDFs. */
  thumbnailUrl?: string
  /** ISO timestamp from Bunny DateCreated when available. */
  dateCreated?: string
  /** ISO timestamp from Bunny LastChanged when available. */
  lastChanged?: string
}

export type LibraryFile = BunnyFile & {
  /** Bunny storage object name (shared when the file appears in multiple categories). */
  name: string
  /** Unique row id for admin ordering, moves, and per-category removal. */
  placementId: string
  sectionId: string | null
  /** How many categories include this storage object. */
  placementCount: number
  customTitle: string
  customDescription: string
}

export type LibraryGroup = {
  id: string
  name: string
  description: string
  parentId: string | null
  files: LibraryFile[]
  children: LibraryGroup[]
  /** Custom album artwork (audio sections). */
  coverUrl?: string
  /** Alias for cover art in playback contexts. */
  artworkUrl?: string
}

export type LibraryView = {
  /** Top-level categories; each may contain one level of child groups. */
  sections: LibraryGroup[]
  unsorted: LibraryFile[]
  error?: string
}

export const GROUP_LABELS: Record<
  Library,
  { parent: string; parentPlural: string; child: string; childPlural: string }
> = {
  documents: {
    parent: 'Category',
    parentPlural: 'Categories',
    child: 'Subcategory',
    childPlural: 'Subcategories',
  },
  audio: { parent: 'Category', parentPlural: 'Categories', child: 'Album', childPlural: 'Albums' },
  books: {
    parent: 'Category',
    parentPlural: 'Categories',
    child: 'Subcategory',
    childPlural: 'Subcategories',
  },
}

export type GroupOption = {
  id: string
  name: string
  /** Display label including the parent, e.g. "Training / Prospecting". */
  label: string
  parentId: string | null
}

export function groupOptions(view: LibraryView): GroupOption[] {
  return view.sections.flatMap((section) => [
    { id: section.id, name: section.name, label: section.name, parentId: null },
    ...section.children.map((child) => ({
      id: child.id,
      name: child.name,
      label: `${section.name} / ${child.name}`,
      parentId: section.id,
    })),
  ])
}

export function countGroupFiles(group: LibraryGroup): number {
  return group.files.length + group.children.reduce((sum, c) => sum + countGroupFiles(c), 0)
}

export function countLibraryFiles(view: LibraryView): number {
  return view.unsorted.length + view.sections.reduce((sum, s) => sum + countGroupFiles(s), 0)
}

export function findGroup(view: LibraryView, id: string): LibraryGroup | undefined {
  for (const section of view.sections) {
    if (section.id === id) return section
    const child = section.children.find((c) => c.id === id)
    if (child) return child
  }
  return undefined
}

export type ActionResult = { ok: true } | { ok: false; error: string }
