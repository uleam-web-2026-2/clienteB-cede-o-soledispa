<script lang="ts">
  import { onMount } from 'svelte'
  import Formulario from './Formulario.svelte'
  const logo = '/roses-lolas-logo.jpeg'
  import { supabase, supabaseConfigured } from './lib/supabase'
  import { listPendingStatus, queueStatusChange, removePendingStatus } from './lib/offlineQueue'
  import {
    createLocalDemoOrder,
    initializeLocalDemo,
    listLocalDemoOrders,
    resetLocalDemo as resetLocalDemoData,
    updateLocalDemoOrderStatus,
  } from './lib/localDemo'
  import type { Pedido, RolUsuario } from './tipos'

  const LOCAL_DEMO_ENABLED = import.meta.env.VITE_ENABLE_LOCAL_DEMO === 'true'
  const LOCAL_DEMO_MODE_KEY = 'roses-lolas.local-demo.enabled'
  const LOCAL_DEMO_ROLE_KEY = 'roses-lolas.local-demo.role'
  let orders: Pedido[] = []
  let selectedOrder: Pedido | null = null
  let loading = true
  let errorMessage = ''
  let authMessage = ''
  let email = ''
  let password = ''
  let sessionEmail = ''
  let sessionUserId: string | null = null
  let userRole: RolUsuario | null = null
  let submittingAuth = false
  let wantsContact = false
  let offlineMode = false
  let localDemoMode = false
  let orderSuccessMessage = ''
  const FILTER_KEY = 'roses-lolas.pedidos.filtro'
  let orderFilter: 'todos' | Pedido['estado'] = 'todos'
  const estados: Pedido['estado'][] = ['recibido', 'confirmado', 'en_preparacion', 'listo', 'pagado', 'cancelado']
  const siguienteEstado: Partial<Record<Pedido['estado'], Pedido['estado']>> = {
    recibido: 'confirmado',
    confirmado: 'en_preparacion',
    en_preparacion: 'listo',
    listo: 'pagado',
  }
  let coupon = ''
  let paymentMessage = ''
  let paymentError = false
  let paymentAvailable = false
  let paymentModuleLoading = false
  let paymentLoadPromise: Promise<void> | null = null
  let paymentRetryRequested = false
  let selectedPendingStatus = new Set<string>()

  function hasHttpStatus(error: unknown, status: number): boolean {
    if (typeof error !== 'object' || error === null) return false
    if ('status' in error && error.status === status) return true
    return status === 401 && 'code' in error &&
      (error.code === 'PGRST301' || error.code === '401')
  }

  $: filteredOrders = orderFilter === 'todos'
    ? orders
    : orders.filter((order) => order.estado === orderFilter)

  function isEstado(value: string): value is Pedido['estado'] {
    return estados.includes(value as Pedido['estado'])
  }

  function readOrderFilter(): void {
    const stored = localStorage.getItem(FILTER_KEY)
    orderFilter = stored === 'todos' || (stored !== null && isEstado(stored))
      ? stored as typeof orderFilter
      : 'todos'
  }

  function setOrderFilter(value: string): void {
    orderFilter = value === 'todos' || isEstado(value) ? value : 'todos'
    localStorage.setItem(FILTER_KEY, orderFilter)
  }

  function handleFilterChange(event: Event): void {
    setOrderFilter((event.currentTarget as HTMLSelectElement).value)
  }

  async function loadOrders(): Promise<void> {
    if (!sessionUserId || !userRole) {
      orders = []
      loading = false
      return
    }

    loading = true
    errorMessage = ''
    if (localDemoMode) {
      try {
        const demoOrders = await listLocalDemoOrders()
        orders = demoOrders
          .filter((order) => userRole === 'florista' || order.cliente?.usuario_id === sessionUserId)
          .sort((left, right) => right.creado_en.localeCompare(left.creado_en))
      } catch (error) {
        orders = []
        errorMessage = `No se pudieron cargar los pedidos de prueba: ${error instanceof Error ? error.message : 'almacenamiento no disponible.'}`
      }
      loading = false
      return
    }

    const { data, error } = await supabase
      .from('pedidos')
      .select('*, cliente:clientes(*), ramo:ramos(*), personalizacion:personalizaciones(*), detalle_pedido:detalles_pedido(*)')
      .order('creado_en', { ascending: false })

    if (error) {
      if (hasHttpStatus(error, 401)) {
        await supabase.auth.signOut({ scope: 'local' })
        sessionEmail = ''
        sessionUserId = null
        userRole = null
        orders = []
        selectedOrder = null
        authMessage = 'Su sesión venció. Inicia sesión otra vez.'
        loading = false
        return
      }
      errorMessage = `No se pudieron cargar los pedidos: ${error.message}`
      orders = []
    } else {
      orders = (data || []) as Pedido[]
    }
    loading = false
  }

  async function showOrder(order: Pedido) {
    selectedOrder = order
  }

  async function changeOrderStatus(order: Pedido): Promise<void> {
    if (userRole !== 'florista') return
    const nextStatus = siguienteEstado[order.estado]
    if (!nextStatus) return
    if (localDemoMode) {
      try {
        const updatedOrder = await updateLocalDemoOrderStatus(order.id, order.estado, nextStatus)
        if (!updatedOrder) {
          await loadOrders()
          errorMessage = 'El pedido cambió en otra acción. Se actualizó el listado; revisa su nuevo estado.'
          return
        }
        orders = orders.map((current) => current.id === order.id ? updatedOrder : current)
        if (selectedOrder?.id === order.id) selectedOrder = updatedOrder
        errorMessage = ''
        orderSuccessMessage = `Pedido #${order.numero} actualizado en este dispositivo.`
      } catch (error) {
        errorMessage = `No se pudo actualizar el pedido de prueba: ${error instanceof Error ? error.message : 'almacenamiento no disponible.'}`
      }
      return
    }
    if (selectedPendingStatus.has(order.id)) {
      errorMessage = `El pedido #${order.numero} ya tiene un cambio pendiente de sincronización.`
      return
    }

    if (!navigator.onLine) {
      const operation = {
        id: crypto.randomUUID(),
        pedidoId: order.id,
        numero: order.numero,
        estadoEsperado: order.estado,
        estadoNuevo: nextStatus,
        createdAt: new Date().toISOString(),
        kind: 'status-change' as const,
      }
      try {
        await queueStatusChange(operation)
        selectedPendingStatus = new Set([...selectedPendingStatus, order.id])
        errorMessage = `Cambio pendiente: el pedido #${order.numero} se guardó sin conexión.`
      } catch (error) {
        errorMessage = `No se pudo guardar el cambio sin conexión: ${error instanceof Error ? error.message : 'almacenamiento no disponible.'}`
      }
      return
    }

    errorMessage = ''
    const { data, error } = await supabase
      .from('pedidos')
      .update({ estado: nextStatus })
      .eq('id', order.id)
      .eq('estado', order.estado)
      .select('*, cliente:clientes(*), ramo:ramos(*), personalizacion:personalizaciones(*), detalle_pedido:detalles_pedido(*)')
      .maybeSingle()

    if (error) {
      if (hasHttpStatus(error, 401)) {
        await supabase.auth.signOut({ scope: 'local' })
        sessionEmail = ''
        sessionUserId = null
        userRole = null
        orders = []
        selectedOrder = null
        authMessage = 'Su sesión venció. Inicia sesión otra vez.'
      }
      errorMessage = `No se pudo cambiar el estado: ${error.message}`
      return
    }

    if (!data) {
      await loadOrders()
      errorMessage = 'El pedido cambió en otra pantalla. Se actualizó el listado; revisa su nuevo estado.'
      return
    }

    orders = orders.map((current) => current.id === order.id ? data as Pedido : current)
    if (selectedOrder?.id === order.id) selectedOrder = data as Pedido
  }

  async function cancelOrder(order: Pedido): Promise<void> {
    if (userRole !== 'cliente' || order.estado !== 'recibido') return
    if (localDemoMode) {
      try {
        const updatedOrder = await updateLocalDemoOrderStatus(order.id, 'recibido', 'cancelado')
        if (!updatedOrder) {
          await loadOrders()
          errorMessage = 'El pedido cambió en otra acción; se actualizó su estado.'
          return
        }
        orders = orders.map((current) => current.id === order.id ? updatedOrder : current)
        if (selectedOrder?.id === order.id) selectedOrder = updatedOrder
        errorMessage = ''
        orderSuccessMessage = `Pedido #${order.numero} cancelado en este dispositivo.`
      } catch (error) {
        errorMessage = `No se pudo cancelar el pedido de prueba: ${error instanceof Error ? error.message : 'almacenamiento no disponible.'}`
      }
      return
    }
    if (!navigator.onLine) {
      errorMessage = 'Necesitas conexión para cancelar un pedido.'
      return
    }

    errorMessage = ''
    const { data, error } = await supabase
      .from('pedidos')
      .update({ estado: 'cancelado' })
      .eq('id', order.id)
      .eq('estado', 'recibido')
      .select('*, cliente:clientes(*), ramo:ramos(*), personalizacion:personalizaciones(*), detalle_pedido:detalles_pedido(*)')
      .maybeSingle()

    if (error) {
      errorMessage = `No se pudo cancelar el pedido: ${error.message}`
      return
    }

    if (!data) {
      await loadOrders()
      errorMessage = 'El pedido cambió en otra pantalla; se actualizó su estado.'
      return
    }

    orders = orders.map((current) => current.id === order.id ? data as Pedido : current)
    if (selectedOrder?.id === order.id) selectedOrder = data as Pedido
  }

  async function syncPendingStatus(): Promise<void> {
    if (localDemoMode || !navigator.onLine || !supabaseConfigured || userRole !== 'florista') return
    try {
      const operations = await listPendingStatus()
      if (operations.length === 0) return
      errorMessage = ''
      let syncMessage = ''
      for (const operation of operations) {
        const { data: actual, error: actualError } = await supabase
          .from('pedidos')
          .select('estado')
          .eq('id', operation.pedidoId)
          .single()

        if (actualError) {
          syncMessage = `No se pudo verificar el pedido #${operation.numero}: ${actualError.message}`
          continue
        }

        if (!actual) {
          await removePendingStatus(operation.id)
          continue
        }

        if (actual.estado !== operation.estadoEsperado) {
          await removePendingStatus(operation.id)
          selectedPendingStatus.delete(operation.pedidoId)
          selectedPendingStatus = new Set(selectedPendingStatus)
          syncMessage = `Se descartó el cambio pendiente del pedido #${operation.numero}: otra persona cambió el estado. Se conserva el estado actual.`
          continue
        }

        const { data, error } = await supabase
          .from('pedidos')
          .update({ estado: operation.estadoNuevo })
          .eq('id', operation.pedidoId)
          .eq('estado', operation.estadoEsperado)
          .select('estado')
          .maybeSingle()

        if (!error && data) {
          await removePendingStatus(operation.id)
          selectedPendingStatus.delete(operation.pedidoId)
          selectedPendingStatus = new Set(selectedPendingStatus)
        } else if (error) {
          syncMessage = `No se pudo sincronizar el pedido #${operation.numero}: ${error.message}`
        } else {
          await removePendingStatus(operation.id)
          selectedPendingStatus.delete(operation.pedidoId)
          selectedPendingStatus = new Set(selectedPendingStatus)
          syncMessage = `El pedido #${operation.numero} cambió durante la sincronización; se conserva el estado de Supabase.`
        }
      }
      await loadOrders()
      if (syncMessage) errorMessage = syncMessage
    } catch (error) {
      errorMessage = `No se pudieron sincronizar los cambios pendientes: ${error instanceof Error ? error.message : 'error de almacenamiento.'}`
    }
  }

  function handlePaymentCompleted(event: Event): Promise<void> {
    const detail = (event as CustomEvent<{ pedido: string }>).detail
    if (!detail?.pedido) return Promise.resolve()
    if (!navigator.onLine) {
      paymentMessage = 'El pago usa un módulo externo y requiere conexión a Internet.'
      paymentError = true
      return Promise.resolve()
    }
    return confirmPaymentModuleOnline(detail.pedido)
  }

  async function confirmPaymentModuleOnline(pedido: string): Promise<void> {
    const moduleUrl = (import.meta.env.VITE_MODULO_PAGO_URL as string | undefined)?.trim()
    if (!moduleUrl) {
      paymentMessage = 'No se pudo validar la conexión con el módulo de pago. No se marcó el pedido como pagado.'
      paymentError = true
      return
    }

    try {
      const response = await fetch(moduleUrl, {
        cache: 'no-store',
        credentials: 'omit',
        mode: 'cors',
      })
      if (!response.ok) throw new Error(`El módulo respondió ${response.status}.`)
    } catch (error) {
      paymentMessage = `No se pudo validar la conexión con el módulo de pago. No se marcó el pedido como pagado. ${error instanceof Error ? error.message : ''}`
      paymentError = true
      return
    }

    const order = orders.find((item) => item.numero === Number(pedido))
    if (!order || userRole !== 'cliente' || order.estado !== 'listo') {
      paymentMessage = 'El pago solo está disponible para un pedido propio que esté listo.'
      paymentError = true
      return
    }
    await changeOrderStatusToPaid(order)
  }

  async function changeOrderStatusToPaid(order: Pedido): Promise<void> {
    if ((userRole !== 'cliente' && userRole !== 'florista') || order.estado !== 'listo') {
      paymentMessage = 'Solo se puede marcar pagado un pedido listo.'
      paymentError = true
      return
    }
    if (localDemoMode) {
      try {
        const updatedOrder = await updateLocalDemoOrderStatus(order.id, 'listo', 'pagado')
        if (!updatedOrder) {
          paymentMessage = 'El pago se aprobó, pero el pedido cambió. Revisa el estado actual.'
          paymentError = true
          await loadOrders()
          return
        }
        orders = orders.map((current) => current.id === order.id ? updatedOrder : current)
        if (selectedOrder?.id === order.id) selectedOrder = updatedOrder
        paymentMessage = `Pago de prueba aprobado. El pedido #${order.numero} se guardó localmente.`
        paymentError = false
      } catch (error) {
        paymentMessage = `El pago se aprobó, pero no se pudo guardar el pedido local: ${error instanceof Error ? error.message : 'almacenamiento no disponible.'}`
        paymentError = true
      }
      return
    }
    const { data, error } = await supabase
      .from('pedidos')
      .update({ estado: 'pagado' })
      .eq('id', order.id)
      .eq('estado', order.estado)
      .select('*, cliente:clientes(*), ramo:ramos(*), personalizacion:personalizaciones(*), detalle_pedido:detalles_pedido(*)')
      .maybeSingle()
    if (!error && data) {
      orders = orders.map((current) => current.id === order.id ? data as Pedido : current)
      if (selectedOrder?.id === order.id) selectedOrder = data as Pedido
      paymentMessage = `Pago aprobado. El pedido #${order.numero} pasó a pagado.`
      paymentError = false
      await registrarEventoEmbudo('completado', order.id)
    } else if (error) {
      paymentMessage = `El pago fue aprobado, pero no se pudo actualizar el pedido: ${error.message}`
      paymentError = true
    } else {
      paymentMessage = 'El pago fue aprobado, pero el pedido cambió mientras se procesaba.'
      paymentError = true
      await loadOrders()
    }
  }

  function handlePaymentRejected(event: Event): void {
    const detail = (event as CustomEvent<{ mensaje?: string }>).detail
    paymentMessage = detail?.mensaje || 'El pago fue rechazado.'
    paymentError = true
  }

  async function registrarEventoEmbudo(etapa: 'llegada' | 'registro' | 'completado', pedidoId?: string): Promise<void> {
    if (localDemoMode || !supabaseConfigured) return
    const { data: sessionData } = await supabase.auth.getSession()
    const userId = sessionData.session?.user.id
    if (!userId) return
    const ref = new URLSearchParams(window.location.search).get('ref') || 'directo'
    const row: Record<string, unknown> = {
      usuario_id: userId,
      origen: ref,
      pedido_id: pedidoId,
    }
    if (etapa === 'llegada') row.llego_en = new Date().toISOString()
    if (etapa === 'registro') row.registro_en = new Date().toISOString()
    if (etapa === 'completado') {
      row.completo_en = new Date().toISOString()
      row.cupon_usado = localStorage.getItem('roses-lolas.cupon') || null
    }
    await supabase.from('eventos_embudo').insert(row)
  }

  async function loadPaymentModule(): Promise<void> {
    const configuredUrl = import.meta.env.VITE_MODULO_PAGO_URL as string | undefined
    const moduleUrl = configuredUrl?.trim()
    if (!moduleUrl) {
      throw new Error('Falta configurar VITE_MODULO_PAGO_URL.')
    }

    const url = new URL(moduleUrl)
    if (url.origin === window.location.origin) {
      throw new Error('El módulo de pago debe estar publicado en otro origen.')
    }
    if (window.location.protocol === 'https:' && url.protocol !== 'https:') {
      throw new Error('El módulo de pago debe usar HTTPS.')
    }
    if (customElements.get('modulo-pago')) return

    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      let settled = false
      const timeout = window.setTimeout(() => {
        fail(new Error(`El módulo de pago no respondió a tiempo: ${moduleUrl}`))
      }, 8000)

      const finish = (): void => {
        if (settled) return
        settled = true
        window.clearTimeout(timeout)
        resolve()
      }

      const fail = (error: Error): void => {
        if (settled) return
        settled = true
        window.clearTimeout(timeout)
        reject(error)
      }

      script.type = 'module'
      script.src = url.href
      script.onerror = () => fail(new Error(`No se pudo cargar el módulo de pago: ${url.href}`))
      customElements.whenDefined('modulo-pago').then(finish)
      document.head.appendChild(script)
    })
  }

  function ensurePaymentModule(): Promise<void> {
    if (paymentAvailable) return Promise.resolve()
    if (paymentLoadPromise) {
      paymentRetryRequested = true
      return paymentLoadPromise
    }

    paymentModuleLoading = true
    paymentLoadPromise = loadPaymentModule()
      .then(() => {
        paymentAvailable = true
        paymentMessage = ''
        paymentError = false
      })
      .catch((error: unknown) => {
        console.warn('El módulo de pago no está disponible.', error)
        paymentAvailable = false
        paymentMessage = 'El pago no está disponible ahora'
        paymentError = true
      })
      .finally(() => {
        paymentModuleLoading = false
        paymentLoadPromise = null
        if (paymentRetryRequested && navigator.onLine && !paymentAvailable) {
          paymentRetryRequested = false
          void ensurePaymentModule()
        }
      })
    return paymentLoadPromise
  }

  async function loadUserRole(userId: string): Promise<RolUsuario | null> {
    const { data, error } = await supabase
      .from('perfiles')
      .select('rol')
      .eq('usuario_id', userId)
      .single()

    if (error || (data?.rol !== 'cliente' && data?.rol !== 'florista')) {
      userRole = null
      orders = []
      loading = false
      authMessage = error
        ? `No se pudo cargar el rol de la cuenta: ${error.message}`
        : 'La cuenta no tiene un rol válido. Contacta a la florista.'
      return null
    }

    userRole = data.rol
    return data.rol
  }

  function enableLocalDemo(): void {
    if (!LOCAL_DEMO_ENABLED) return
    localDemoMode = true
    localStorage.setItem(LOCAL_DEMO_MODE_KEY, 'true')
    localStorage.removeItem(LOCAL_DEMO_ROLE_KEY)
    setOrderFilter('todos')
    sessionEmail = ''
    sessionUserId = null
    userRole = null
    orders = []
    selectedOrder = null
    errorMessage = ''
    orderSuccessMessage = ''
    paymentMessage = ''
    paymentError = false
    selectedPendingStatus = new Set()
    authMessage = 'Elige un perfil de prueba. Los datos se guardan solo en este dispositivo.'
    loading = false
  }

  async function selectLocalDemoRole(role: RolUsuario): Promise<void> {
    if (!localDemoMode) return
    const userId = role === 'cliente' ? 'demo-cliente-01' : 'demo-florista-01'
    sessionEmail = role === 'cliente' ? 'cliente@ejemplo.invalid' : 'florista@ejemplo.invalid'
    sessionUserId = userId
    userRole = role
    selectedOrder = null
    errorMessage = ''
    orderSuccessMessage = ''
    paymentMessage = ''
    paymentError = false
    localStorage.setItem(LOCAL_DEMO_ROLE_KEY, role)
    try {
      await initializeLocalDemo()
      await loadOrders()
      authMessage = `Perfil ${role} de prueba activo. No se conecta a Supabase.`
    } catch (error) {
      orders = []
      loading = false
      authMessage = `No se pudieron preparar los datos locales: ${error instanceof Error ? error.message : 'almacenamiento no disponible.'}`
    }
  }

  async function resetDemoData(): Promise<void> {
    try {
      await resetLocalDemoData()
      sessionStorage.removeItem('roses-lolas.nuevo-pedido.borrador.local-demo.demo-cliente-01')
      sessionStorage.removeItem('roses-lolas.nuevo-pedido.borrador.local-demo.invitado')
      selectedOrder = null
      setOrderFilter('todos')
      await loadOrders()
      orderSuccessMessage = 'Los pedidos de prueba se restablecieron en este dispositivo.'
      errorMessage = ''
    } catch (error) {
      errorMessage = `No se pudieron restablecer los datos de prueba: ${error instanceof Error ? error.message : 'almacenamiento no disponible.'}`
    }
  }

  function exitLocalDemo(): void {
    localStorage.removeItem(LOCAL_DEMO_MODE_KEY)
    localStorage.removeItem(LOCAL_DEMO_ROLE_KEY)
    window.location.reload()
  }

  async function signIn() {
    if (localDemoMode) return
    submittingAuth = true
    authMessage = ''
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      authMessage = `No se pudo iniciar sesión: ${error.message}`
    } else {
      sessionEmail = data.user?.email || email
      const userId = data.user?.id || null
      const role = userId ? await loadUserRole(userId) : null
      sessionUserId = userId
      if (role) {
        authMessage = `Sesión iniciada como ${role}.`
        await registrarEventoEmbudo('registro')
        await loadOrders()
        await syncPendingStatus()
      }
    }
    submittingAuth = false
  }

  async function signUp() {
    if (localDemoMode) return
    submittingAuth = true
    authMessage = ''
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { aceptar_contacto: wantsContact },
      },
    })
    if (error) {
      authMessage = `No se pudo registrar: ${error.message}`
    } else if (data.session) {
      sessionEmail = data.user?.email || email
      const userId = data.user?.id || null
      const role = userId ? await loadUserRole(userId) : null
      sessionUserId = userId
      if (role) {
        authMessage = 'Registro creado. Sesión iniciada como cliente.'
        await registrarEventoEmbudo('registro')
        await loadOrders()
      }
    } else {
      authMessage = 'Revisa tu correo y confirma el registro antes de iniciar sesión.'
    }
    submittingAuth = false
  }

  async function signOut() {
    if (localDemoMode) {
      localStorage.removeItem(LOCAL_DEMO_ROLE_KEY)
      sessionEmail = ''
      sessionUserId = null
      userRole = null
      orders = []
      selectedOrder = null
      orderSuccessMessage = ''
      paymentMessage = ''
      paymentError = false
      authMessage = 'Perfil de prueba cerrado. Elige otro perfil o sal del modo local.'
      return
    }
    const { error } = await supabase.auth.signOut()
    if (error) {
      authMessage = `No se pudo cerrar sesión: ${error.message}`
      return
    }
    sessionEmail = ''
    sessionUserId = null
    userRole = null
    orders = []
    selectedOrder = null
    authMessage = 'Sesión cerrada.'
  }

  async function addOrder(order: {
    cliente: Omit<NonNullable<Pedido['cliente']>, 'id' | 'creado_en'>
    ramo: Omit<NonNullable<Pedido['ramo']>, 'id' | 'creado_en'>
    personalizacion: Omit<NonNullable<Pedido['personalizacion']>, 'id' | 'pedido_id' | 'creado_en'>
    detalle_pedido: Omit<NonNullable<Pedido['detalle_pedido']>, 'id' | 'pedido_id' | 'creado_en'>
  }) {
    if (localDemoMode) {
      if (!sessionEmail || !sessionUserId || userRole !== 'cliente') {
        throw new Error('Selecciona el perfil cliente de prueba para crear pedidos locales.')
      }
      await createLocalDemoOrder(order, sessionUserId)
      await loadOrders()
      orderSuccessMessage = 'Pedido de prueba guardado en este dispositivo; no se envió a Supabase.'
      return
    }

    if (!sessionEmail || !sessionUserId || userRole !== 'cliente') {
      throw new Error('Solo una cuenta de cliente puede crear pedidos.')
    }

    const { data: cliente, error: clienteError } = await supabase.from('clientes').insert(order.cliente).select('id').single()
    if (clienteError) throw clienteError
    const { data: ramo, error: ramoError } = await supabase.from('ramos').insert(order.ramo).select('id').single()
    if (ramoError) throw ramoError
    const { data: pedido, error: pedidoError } = await supabase
      .from('pedidos')
      .insert({ cliente_id: cliente.id, ramo_id: ramo.id })
      .select('id')
      .single()
    if (pedidoError) throw pedidoError

    const { error: personalizationError } = await supabase
      .from('personalizaciones')
      .insert({ ...order.personalizacion, pedido_id: pedido.id })
    if (personalizationError) throw personalizationError
    const { error: detailError } = await supabase
      .from('detalles_pedido')
      .insert({ ...order.detalle_pedido, pedido_id: pedido.id })
    if (detailError) throw detailError

    await registrarEventoEmbudo('completado', pedido.id)
    await loadOrders()
  }

  onMount(async () => {
    offlineMode = !navigator.onLine
    window.addEventListener('offline', () => offlineMode = true)
    window.addEventListener('online', () => {
      offlineMode = false
      void syncPendingStatus()
      if (!paymentAvailable) void ensurePaymentModule()
    })
    readOrderFilter()
    coupon = new URLSearchParams(window.location.search).get('ref') ? 'BIENVENIDA10' : ''
    if (coupon) localStorage.setItem('roses-lolas.cupon', coupon)
    else coupon = localStorage.getItem('roses-lolas.cupon') || ''
    void ensurePaymentModule()

    if (LOCAL_DEMO_ENABLED && localStorage.getItem(LOCAL_DEMO_MODE_KEY) === 'true') {
      localDemoMode = true
      const savedRole = localStorage.getItem(LOCAL_DEMO_ROLE_KEY)
      if (savedRole === 'cliente' || savedRole === 'florista') {
        await selectLocalDemoRole(savedRole)
      } else {
        loading = false
      }
      return
    }

    const pendingOperations = await listPendingStatus()
    selectedPendingStatus = new Set(pendingOperations.map((operation) => operation.pedidoId))
    if (!supabaseConfigured) {
      loading = false
      errorMessage = 'Configura VITE_SUPABASE_ANON_KEY en un archivo .env para conectar Supabase.'
      return
    }
    const { data } = await supabase.auth.getSession()
    const user = data.session?.user
    if (!user) {
      loading = false
      return
    }

    const role = await loadUserRole(user.id)
    sessionEmail = user.email || ''
    sessionUserId = user.id
    if (role) {
      await registrarEventoEmbudo('llegada')
      await loadOrders()
      await syncPendingStatus()
    }
  })
</script>

<header class="site-header">
  <a class="brand" href="#pedidos">
    <img src={logo} alt="" />
    <strong>Roses Lolas</strong>
  </a>
  <nav aria-label="Navegación principal">
    <ul>
      <li><a href="#pedidos">Pedidos</a></li>
      <li><a href="#nuevo-pedido">Nuevo pedido</a></li>
      <li><a href="#sesion">Sesión</a></li>
      <li><a href="/privacidad.html">Privacidad</a></li>
    </ul>
  </nav>
</header>

<main>
  {#if localDemoMode}
    <p class="offline-note" role="status">
    Modo de prueba local: funciona sin Internet. La sesión y los pedidos se guardan en este dispositivo y no se envían ni sincronizan con Supabase.
    </p>
  {:else if offlineMode}
    <p class="offline-note" role="status">
      Sin conexión: los datos de Supabase y los pagos externos requieren Internet. Puedes activar el modo local de prueba si está habilitado.
    </p>
  {/if}
  {#if userRole === 'florista' && selectedPendingStatus.size > 0}
    <p class="state-note" role="status">
      {selectedPendingStatus.size} cambio{selectedPendingStatus.size === 1 ? '' : 's'} de estado pendiente{selectedPendingStatus.size === 1 ? '' : 's'} de sincronización.
    </p>
  {/if}
  <div class="page-heading">
    <div>
      <p class="eyebrow">Panel de trabajo</p>
      <h1>{userRole === 'cliente' ? 'Mis pedidos' : 'Pedidos por preparar'}</h1>
    </div>
    <p>
      {#if localDemoMode}
        Datos ficticios de prueba almacenados solo en este dispositivo.
      {:else}
        {userRole === 'florista' ? 'Consulta todos los pedidos y avanza su preparación.' : 'Consulta de forma privada los pedidos de tu cuenta.'}
      {/if}
    </p>
  </div>

  <section id="pedidos" aria-labelledby="titulo-hoy" data-glow class="spotlight-card">
    <h2 id="titulo-hoy">{userRole === 'cliente' ? 'Mis pedidos' : 'Pedidos registrados'}</h2>
    <div class="filter-row">
      <label for="filtro-estado">Filtrar por estado</label>
      <select id="filtro-estado" value={orderFilter} on:change={handleFilterChange}>
        <option value="todos">Todos</option>
        {#each estados as estado}
          <option value={estado}>{estado.replace('_', ' ')}</option>
        {/each}
      </select>
    </div>
    {#if !sessionUserId && !loading}
      <p class="state-note">{localDemoMode ? 'Elige un perfil de prueba en la sección Sesión.' : 'Inicia sesión para consultar tus pedidos.'}</p>
    {/if}
    {#if sessionUserId && !userRole && !loading}<p class="state-note">No se pudo cargar el rol de esta cuenta.</p>{/if}
    {#if loading}<p class="state-note">{localDemoMode ? 'Cargando pedidos guardados en este dispositivo...' : 'Cargando datos desde Supabase...'}</p>{/if}
    {#if errorMessage}<p class="error-message" role="alert">{errorMessage}</p>{/if}
    {#if orderSuccessMessage}<p class="success-message" role="status">{orderSuccessMessage}</p>{/if}
    {#if sessionUserId && userRole && !loading && !errorMessage && orders.length === 0}<p class="state-note">{localDemoMode ? 'No hay pedidos locales todavía.' : 'No hay pedidos registrados todavía.'}</p>{/if}
    {#if !loading && !errorMessage && orders.length > 0 && filteredOrders.length === 0}<p class="state-note">Ningún pedido coincide con el filtro.</p>{/if}
    {#if filteredOrders.length > 0}
      <div class="tabla-scroll">
        <table>
          <caption>{localDemoMode ? 'Pedidos de prueba guardados en este dispositivo' : 'Pedidos cargados desde la tabla pedidos'}</caption>
          <thead><tr><th>N.º</th><th>Ramo personalizado</th><th>Estado</th><th>Acción</th></tr></thead>
          <tbody>
            {#each filteredOrders as order}
              <tr>
                <th scope="row">{order.numero}</th>
                <td>{order.ramo?.tamano} · {order.ramo?.flores}<br /><small>{order.personalizacion?.ocasion} · {order.personalizacion?.colores}</small></td>
                <td><span class="status-badge">{order.estado.replace('_', ' ')}</span></td>
                <td>
                  {#if selectedPendingStatus.has(order.id)}
                    <span class="pending-note">Pendiente</span>
                  {/if}
                  <button class="link-button" type="button" on:click={() => showOrder(order)}>Ver detalle</button>
                  {#if userRole === 'florista' && siguienteEstado[order.estado]}
                    <button class="link-button" type="button" on:click={() => changeOrderStatus(order)} disabled={selectedPendingStatus.has(order.id)}>
                      {selectedPendingStatus.has(order.id) ? 'Cambio pendiente' : `Pasar a ${siguienteEstado[order.estado]?.replace('_', ' ')}`}
                    </button>
                  {/if}
                  {#if userRole === 'cliente' && order.estado === 'recibido'}
                    <button class="link-button" type="button" on:click={() => cancelOrder(order)} disabled={offlineMode && !localDemoMode}>
                      Cancelar pedido
                    </button>
                  {/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </section>

  <section id="pagos" class="payment-section spotlight-card" aria-labelledby="titulo-pagos">
    <div class="section-heading">
      <div><p class="eyebrow">Pago de prueba</p><h2 id="titulo-pagos">Módulo de pago</h2></div>
      {#if coupon}<p class="coupon" data-cupon>{coupon}: 10% de descuento</p>{/if}
    </div>
    {#if selectedOrder && userRole === 'cliente' && selectedOrder.estado === 'listo'}
      {#if localDemoMode && offlineMode}
        <p class="state-note" role="status">El pago requiere Internet porque se procesa desde el módulo de pago alojado en otra URL. Los demás pedidos de prueba siguen disponibles offline.</p>
      {:else if paymentModuleLoading}
        <p class="state-note" role="status">Cargando el módulo de pago...</p>
      {:else if paymentAvailable}
        <modulo-pago
          monto="45"
          pedido={String(selectedOrder.numero)}
          cupon={coupon}
          on:pago-completado={handlePaymentCompleted}
          on:pago-rechazado={handlePaymentRejected}
        ></modulo-pago>
      {:else}
        <p class="error-message" role="alert">El pago no está disponible ahora</p>
      {/if}
    {:else if selectedOrder && userRole === 'cliente'}
      <p class="state-note">El pago se habilita cuando la florista marque el pedido como listo.</p>
    {:else if selectedOrder && userRole === 'florista'}
      <p class="state-note">La florista actualiza el estado desde el listado; el pago del cliente se habilita al estar listo.</p>
    {:else if localDemoMode && userRole === 'cliente'}
      <p class="state-note">Selecciona un pedido listo para pagar. El módulo de pago de la URL independiente requiere conexión a Internet.</p>
    {:else}
      <p class="state-note">Inicia sesión y abre el detalle de un pedido listo para pagar.</p>
    {/if}
    {#if paymentMessage && selectedOrder && userRole === 'cliente' && !(localDemoMode && offlineMode)}<p class={paymentError ? 'error-message' : 'success-message'} role={paymentError ? 'alert' : 'status'}>{paymentMessage}</p>{/if}
  </section>

  {#if selectedOrder}
    <section class="detail-card spotlight-card" aria-labelledby="detalle-titulo">
      <div class="section-heading">
        <div><p class="eyebrow">Registro seleccionado</p><h2 id="detalle-titulo">Detalle del pedido #{selectedOrder.numero}</h2></div>
        <button class="secondary-button" type="button" on:click={() => selectedOrder = null}>Cerrar detalle</button>
      </div>
      <div class="detail-grid">
        <p><strong>Cliente:</strong> {selectedOrder.cliente?.nombre} · {selectedOrder.cliente?.correo}</p>
        <p><strong>Ramo:</strong> {selectedOrder.ramo?.tamano}, {selectedOrder.ramo?.flores}, {selectedOrder.ramo?.follaje}</p>
        <p><strong>Personalización:</strong> {selectedOrder.personalizacion?.ocasion}; colores {selectedOrder.personalizacion?.colores}; {selectedOrder.personalizacion?.envoltura}</p>
        <p><strong>Dedicatoria:</strong> {selectedOrder.personalizacion?.dedicatoria || 'Sin dedicatoria'}</p>
        <p><strong>Detalles:</strong> {selectedOrder.detalle_pedido?.preferencias}</p>
        <p><strong>Observaciones:</strong> {selectedOrder.detalle_pedido?.observaciones}</p>
      </div>
    </section>
  {/if}

  <section id="sesion" class="auth-section spotlight-card" aria-labelledby="titulo-sesion">
    <div class="section-heading">
      <div><p class="eyebrow">Acceso</p><h2 id="titulo-sesion">{localDemoMode ? 'Modo de prueba local' : 'Sesión de usuario'}</h2></div>
      {#if localDemoMode}
        <div class="demo-actions">
          {#if sessionEmail}<button class="secondary-button" type="button" on:click={signOut}>Cambiar perfil</button>{/if}
          <button class="secondary-button" type="button" on:click={resetDemoData}>Restablecer datos</button>
          <button class="secondary-button" type="button" on:click={exitLocalDemo}>Salir del modo local</button>
        </div>
      {:else if sessionEmail}
        <button class="secondary-button" type="button" on:click={signOut}>Cerrar sesión</button>
      {/if}
    </div>
    {#if localDemoMode}
      {#if sessionEmail}
        <p class="state-note" role="status">Perfil ficticio: <strong>{userRole}</strong>. Los cambios quedan en este dispositivo y no representan una cuenta real.</p>
      {:else}
        <p class="state-note">Selecciona un perfil ficticio para probar la aplicación sin iniciar sesión ni conectarte a Supabase.</p>
        <div class="demo-actions">
          <button class="secondary-button" type="button" on:click={() => selectLocalDemoRole('cliente')}>Entrar como cliente de prueba</button>
          <button class="secondary-button" type="button" on:click={() => selectLocalDemoRole('florista')}>Entrar como florista de prueba</button>
        </div>
      {/if}
    {:else if sessionEmail}
      <p class="state-note">Sesión iniciada como <strong>{sessionEmail}</strong> · Rol: <strong>{userRole || 'sin asignar'}</strong></p>
    {:else}
      <form class="auth-form" on:submit|preventDefault={signIn}>
        <label for="correo-sesion">Correo de prueba</label><input id="correo-sesion" type="email" bind:value={email} required />
        <label for="clave-sesion">Contraseña</label><input id="clave-sesion" type="password" bind:value={password} required />
        <label for="acepta-contacto"><input id="acepta-contacto" type="checkbox" bind:checked={wantsContact} /> ¿Podemos escribirte para una pregunta corta sobre tu experiencia? (opcional)</label>
        <button type="submit" disabled={submittingAuth}>{submittingAuth ? 'Procesando...' : 'Iniciar sesión'}</button>
        <button type="button" on:click={signUp} disabled={submittingAuth}>Registrarme</button>
        <p class="state-note">Las cuentas nuevas son clientes. El rol florista lo asigna una persona administradora en Supabase.</p>
      </form>
    {/if}
    {#if LOCAL_DEMO_ENABLED && !localDemoMode}
      <p class="state-note">El modo local usa datos ficticios guardados en este dispositivo; no sustituye Supabase ni sincroniza esos pedidos.</p>
      <button class="secondary-button" type="button" on:click={enableLocalDemo}>Activar modo de prueba local</button>
    {/if}
    {#if authMessage}<p class="success-message" role="status">{authMessage}</p>{/if}
  </section>

  {#if !localDemoMode || userRole}
    {#key sessionUserId || 'sin-sesion'}
      <Formulario {sessionEmail} {sessionUserId} {userRole} {localDemoMode} {offlineMode} onCreate={addOrder} />
    {/key}
  {/if}
</main>

<footer><p><strong>Roses Lolas</strong> · {localDemoMode ? 'Modo local: datos ficticios solo en este dispositivo' : 'Datos administrados con Supabase'}</p></footer>
