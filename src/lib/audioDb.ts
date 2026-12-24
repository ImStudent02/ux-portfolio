// Minimal IndexedDB helper for browser-uploaded audio files.
// Stores large audio blobs safely outside localStorage (which has a ~5 MB quota).

const DB_NAME = 'ux_portfolio_audio_v1'
const STORE_NAME = 'tracks'
const DB_VERSION = 1

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser.'))
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error ?? new Error('Failed to open audio database.'))
  })
}

export async function saveAudioBlob(trackId: string, blob: Blob): Promise<void> {
  const db = await openAudioDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put(blob, trackId)
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error ?? new Error('Failed to store audio file.'))
    })
  } finally {
    db.close()
  }
}

export async function getAudioBlob(trackId: string): Promise<Blob | null> {
  const db = await openAudioDb()
  try {
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(trackId)
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null)
      req.onerror = () => reject(req.error ?? new Error('Failed to read audio file.'))
    })
  } finally {
    db.close()
  }
}

export async function deleteAudioBlob(trackId: string): Promise<void> {
  try {
    const db = await openAudioDb()
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite')
        tx.objectStore(STORE_NAME).delete(trackId)
        tx.oncomplete = () => resolve()
        tx.onerror = () => reject(tx.error ?? new Error('Failed to delete audio file.'))
      })
    } finally {
      db.close()
    }
  } catch {
    // Ignore cleanup errors gracefully
  }
}
