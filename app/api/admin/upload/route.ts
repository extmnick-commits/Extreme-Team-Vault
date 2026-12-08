import { NextResponse } from 'next/server'
import { isAdmin } from '@/app/lib/session'
import {
  createStagingObjectName,
  putStagingObject,
} from '@/lib/bunnyStorage'
import {
  ALLOWED_CONTENT_TYPES,
  MAX_UPLOAD_BYTES,
  isLibrary,
} from '@/lib/libraryTypes'

function contentTypeFor(file: File): string {
  if (file.type) return file.type
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  if (ext === 'pdf') return 'application/pdf'
  if (ext === 'mp3') return 'audio/mpeg'
  if (ext === 'm4a') return 'audio/mp4'
  if (ext === 'wav') return 'audio/wav'
  return 'application/octet-stream'
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'Invalid upload body.' }, { status: 400 })
  }

  const libraryRaw = formData.get('library')
  const file = formData.get('file')
  if (!isLibrary(libraryRaw) || !(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: 'Invalid upload.' }, { status: 400 })
  }

  const library = libraryRaw
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: 'File is larger than 500 MB.' }, { status: 400 })
  }

  const contentType = contentTypeFor(file)
  if (!ALLOWED_CONTENT_TYPES[library].includes(contentType)) {
    return NextResponse.json({ error: 'File type is not allowed for this library.' }, { status: 400 })
  }

  const stagingName = createStagingObjectName(library, file.name)

  try {
    const bytes = new Uint8Array(await file.arrayBuffer())
    await putStagingObject(stagingName, bytes, {
      size: file.size,
      contentType,
    })
    return NextResponse.json({ stagingName })
  } catch (error) {
    console.error('[admin/upload]', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Upload failed.' },
      { status: 500 },
    )
  }
}