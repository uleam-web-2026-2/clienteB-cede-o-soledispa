import type { EstadoPedido, Pedido } from '../tipos'

type NewLocalOrder = {
  cliente: Omit<NonNullable<Pedido['cliente']>, 'id' | 'creado_en'>
  ramo: Omit<NonNullable<Pedido['ramo']>, 'id' | 'creado_en'>
  personalizacion: Omit<NonNullable<Pedido['personalizacion']>, 'id' | 'pedido_id' | 'creado_en'>
  detalle_pedido: Omit<NonNullable<Pedido['detalle_pedido']>, 'id' | 'pedido_id' | 'creado_en'>
}

interface LocalDemoState {
  key: 'state'
  nextOrderNumber: number
  orders: Pedido[]
}

const DB_NAME = 'roses-lolas-local-demo'
const STORE_NAME = 'state'
const STATE_KEY = 'state'
const CLIENT_ID = 'demo-cliente-01'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function createSeedState(): LocalDemoState {
  const createdAt = new Date(Date.now() - 60_000).toISOString()
  const readyAt = new Date(Date.now() - 30_000).toISOString()
  const client = {
    id: 'demo-cliente-01',
    usuario_id: CLIENT_ID,
    nombre: 'Cliente de prueba',
    telefono: '0000000000',
    correo: 'cliente@ejemplo.invalid',
    creado_en: createdAt,
  }
  const readyClient = { ...client, id: 'demo-cliente-02', nombre: 'Cliente demo listo' }

  return {
    key: STATE_KEY,
    nextOrderNumber: 9003,
    orders: [
      {
        id: 'demo-pedido-9001',
        numero: 9001,
        cliente_id: client.id,
        ramo_id: 'demo-ramo-9001',
        estado: 'recibido',
        creado_en: createdAt,
        cliente: client,
        ramo: {
          id: 'demo-ramo-9001',
          usuario_id: CLIENT_ID,
          tamano: 'Mediano',
          flores: 'Rosas rojas',
          follaje: 'Eucalipto',
          extras: 'Tarjeta de prueba',
          creado_en: createdAt,
        },
        personalizacion: {
          id: 'demo-personalizacion-9001',
          pedido_id: 'demo-pedido-9001',
          ocasion: 'Aniversario',
          colores: 'Rojo y blanco',
          envoltura: 'Papel kraft',
          dedicatoria: 'Con cariño',
          creado_en: createdAt,
        },
        detalle_pedido: {
          id: 'demo-detalle-9001',
          pedido_id: 'demo-pedido-9001',
          preferencias: 'Sin flores adicionales',
          observaciones: 'Pedido ficticio para probar la aplicación',
          instrucciones_armado: 'Incluir tarjeta de prueba',
          creado_en: createdAt,
        },
      },
      {
        id: 'demo-pedido-9002',
        numero: 9002,
        cliente_id: readyClient.id,
        ramo_id: 'demo-ramo-9002',
        estado: 'listo',
        creado_en: readyAt,
        cliente: readyClient,
        ramo: {
          id: 'demo-ramo-9002',
          usuario_id: CLIENT_ID,
          tamano: 'Pequeño',
          flores: 'Tulipanes amarillos',
          follaje: 'Ruscus',
          extras: 'Lazo decorativo',
          creado_en: readyAt,
        },
        personalizacion: {
          id: 'demo-personalizacion-9002',
          pedido_id: 'demo-pedido-9002',
          ocasion: 'Cumpleaños',
          colores: 'Amarillo y verde',
          envoltura: 'Papel decorativo',
          dedicatoria: 'Feliz cumpleaños',
          creado_en: readyAt,
        },
        detalle_pedido: {
          id: 'demo-detalle-9002',
          pedido_id: 'demo-pedido-9002',
          preferencias: 'Sin preferencias adicionales',
          observaciones: 'Pedido ficticio listo para probar el pago online',
          instrucciones_armado: 'Añadir lazo',
          creado_en: readyAt,
        },
      },
    ],
  }
}

export async function initializeLocalDemo(): Promise<Pedido[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite')
    const store = transaction.objectStore(STORE_NAME)
    const request = store.get(STATE_KEY)
    let orders: Pedido[] = []

    request.onsuccess = () => {
      const state = request.result as LocalDemoState | undefined
      if (state) {
        orders = state.orders
      } else {
        const seed = createSeedState()
        orders = seed.orders
        store.put(seed)
      }
    }
    transaction.oncomplete = () => {
      db.close()
      resolve(orders)
    }
    transaction.onerror = () => {
      db.close()
      reject(transaction.error)
    }
    transaction.onabort = () => {
      db.close()
      reject(transaction.error)
    }
  })
}

export async function listLocalDemoOrders(): Promise<Pedido[]> {
  const db = await openDb()
  const orders = await new Promise<Pedido[]>((resolve, reject) => {
    const request = db.transaction(STORE_NAME, 'readonly')
      .objectStore(STORE_NAME)
      .get(STATE_KEY)
    request.onsuccess = () => {
      const state = request.result as LocalDemoState | undefined
      resolve(state?.orders ?? [])
    }
    request.onerror = () => reject(request.error)
  })
  db.close()
  return orders
}

export async function createLocalDemoOrder(
  input: NewLocalOrder,
  userId: string,
): Promise<Pedido> {
  await initializeLocalDemo()
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite')
    const store = transaction.objectStore(STORE_NAME)
    const request = store.get(STATE_KEY)
    let createdOrder: Pedido | undefined

    request.onsuccess = () => {
      const state = request.result as LocalDemoState | undefined
      if (!state) {
        transaction.abort()
        return
      }
      const now = new Date().toISOString()
      const orderId = crypto.randomUUID()
      const clientId = crypto.randomUUID()
      const bouquetId = crypto.randomUUID()
      const personalizationId = crypto.randomUUID()
      const detailId = crypto.randomUUID()
      createdOrder = {
        id: orderId,
        numero: state.nextOrderNumber,
        cliente_id: clientId,
        ramo_id: bouquetId,
        estado: 'recibido',
        creado_en: now,
        cliente: { id: clientId, creado_en: now, ...input.cliente, usuario_id: userId },
        ramo: { id: bouquetId, creado_en: now, ...input.ramo, usuario_id: userId },
        personalizacion: {
          id: personalizationId,
          pedido_id: orderId,
          creado_en: now,
          ...input.personalizacion,
        },
        detalle_pedido: {
          id: detailId,
          pedido_id: orderId,
          creado_en: now,
          ...input.detalle_pedido,
        },
      }
      state.nextOrderNumber += 1
      state.orders = [createdOrder, ...state.orders]
      store.put(state)
    }
    transaction.oncomplete = () => {
      db.close()
      if (createdOrder) resolve(createdOrder)
      else reject(new Error('No se pudo guardar el pedido local de prueba.'))
    }
    transaction.onerror = () => {
      db.close()
      reject(transaction.error)
    }
    transaction.onabort = () => {
      db.close()
      reject(transaction.error || new Error('Se canceló el guardado del pedido local.'))
    }
  })
}

export async function updateLocalDemoOrderStatus(
  orderId: string,
  expectedStatus: EstadoPedido,
  nextStatus: EstadoPedido,
): Promise<Pedido | null> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite')
    const store = transaction.objectStore(STORE_NAME)
    const request = store.get(STATE_KEY)
    let updatedOrder: Pedido | null = null

    request.onsuccess = () => {
      const state = request.result as LocalDemoState | undefined
      if (!state) return
      const order = state.orders.find(
        (item) => item.id === orderId && item.estado === expectedStatus,
      )
      if (!order) return
      updatedOrder = { ...order, estado: nextStatus }
      state.orders = state.orders.map((item) =>
        item.id === orderId ? updatedOrder as Pedido : item,
      )
      store.put(state)
    }
    transaction.oncomplete = () => {
      db.close()
      resolve(updatedOrder)
    }
    transaction.onerror = () => {
      db.close()
      reject(transaction.error)
    }
    transaction.onabort = () => {
      db.close()
      reject(transaction.error)
    }
  })
}

export async function resetLocalDemo(): Promise<Pedido[]> {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite')
    const seed = createSeedState()
    transaction.objectStore(STORE_NAME).put(seed)
    transaction.oncomplete = () => {
      db.close()
      resolve(seed.orders)
    }
    transaction.onerror = () => {
      db.close()
      reject(transaction.error)
    }
    transaction.onabort = () => {
      db.close()
      reject(transaction.error)
    }
  })
}
