export interface PendingOrderStatus {
  id: string
  pedidoId: string
  numero: number
  estadoEsperado: string
  estadoNuevo: string
  createdAt: string
  kind: 'status-change'
}

const DB_NAME = 'roses-lolas-offline'
const STORE_NAME = 'pending-status'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function queueStatusChange(operation: PendingOrderStatus): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).put(operation)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
  })
  db.close()
}

export async function listPendingStatus(): Promise<PendingOrderStatus[]> {
  const db = await openDb()
  const operations = await new Promise<PendingOrderStatus[]>((resolve, reject) => {
    const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAll()
    request.onsuccess = () => resolve(request.result as PendingOrderStatus[])
    request.onerror = () => reject(request.error)
  })
  db.close()
  return operations
}

export async function removePendingStatus(id: string): Promise<void> {
  const db = await openDb()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).delete(id)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
  })
  db.close()
}
