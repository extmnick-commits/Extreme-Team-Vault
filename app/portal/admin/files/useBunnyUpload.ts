'use client'

import { useCallback } from 'react'
import {
  ALLOWED_CONTENT_TYPES,
  MAX_UPLOAD_BYTES,
  isPdfLibrary,
  type Library,
} from '@/lib/libraryTypes'

const EXTENSION_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  wav: 'audio/wav',
}

export function contentTypeFor(file: File): string {
  if (file.type) return file.type
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return EXTENSION_TYPES[ext] ?? 'application/octet-stream'
}

export function validateFile(file: File, library: Library): string | undefined {
  if (file.size > MAX_UPLOAD_BYTES) return 'File is larger than 500 MB.'
  if (!ALLOWED_CONTENT_TYPES[library].includes(contentTypeFor(file))) {
    return isPdfLibrary(library)
      ? 'Only PDF files are allowed.'
      : 'Only MP3, M4A, or WAV audio is allowed.'
  }
  return undefined
}

type UploadResponse = { stagingName: string } | { error: string }

/**
 * Uploads a file to the Bunny Storage staging folder via `/api/admin/upload`.
 * Returns the staging object name for {@link finalizeUpload}.
 */
export function useBunnyUpload(library: Library) {
  return useCallback(
    async (file: File, onProgress?: (percentage: number) => void): Promise<string> => {
      const invalid = validateFile(file, library)
      if (invalid) throw new Error(invalid)

      const formData = new FormData()
      formData.append('library', library)
      formData.append('file', file, file.name)

      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', '/api/admin/upload')
        xhr.responseType = 'json'

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable && onProgress) {
            onProgress(Math.round((event.loaded / event.total) * 100))
          }
        }

        xhr.onload = () => {
          const body = xhr.response as UploadResponse | null
          if (xhr.status >= 200 && xhr.status < 300 && body && 'stagingName' in body) {
            resolve(body.stagingName)
            return
          }
          const message =
            body && 'error' in body && typeof body.error === 'string'
              ? body.error
              : 'Upload failed.'
          reject(new Error(message))
        }

        xhr.onerror = () => reject(new Error('Upload failed.'))
        xhr.send(formData)
      })
    },
    [library],
  )
}