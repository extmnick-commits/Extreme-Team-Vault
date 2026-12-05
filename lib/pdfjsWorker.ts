'use client'

let workerReady: Promise<void> | null = null

/** Load pdfjs-dist with the worker served from this app (same origin). */
export async function loadPdfJs() {
  const pdfjs = await import('pdfjs-dist')
  if (!workerReady) {
    workerReady = Promise.resolve().then(() => {
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
    })
  }
  await workerReady
  return pdfjs
}