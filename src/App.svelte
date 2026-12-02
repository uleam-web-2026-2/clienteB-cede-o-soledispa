<script lang="ts">
  import { onMount } from 'svelte'
  import Formulario from './Formulario.svelte'
  const logo = '/roses-lolas-logo.jpeg'
  import { supabase, supabaseConfigured } from './lib/supabase'
  import { listPendingStatus, queueStatusChange, removePendingStatus } from './lib/offlineQueue'
  import type { Pedido, RolUsuario } from './tipos'

  type AnalyticsConsent = 'pending' | 'accepted' | 'rejected'
  type AnalyticsWindow = Window & {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }

  const GA4_MEASUREMENT_ID = (import.meta.env.VITE_GA4_MEASUREMENT_ID as string | undefined)?.trim() || ''
  const ANALYTICS_CONSENT_KEY = 'roses-lolas.analytics-consent'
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
  const FILTER_KEY = 'roses-lolas.pedidos.filtro'
  let orderFilter: 'todos' | Pedido['estado'] = 'todos'
  const estados: Pedido['estado'][] = ['recibido', 'confirmado', 'en_preparacion', 'listo', 'pagado', 'cancelado']
  const siguienteEstado: Partial<Record<Pedido['estado'], Pedido['estado']>> = {
    recibido: 'confirmado',
    confirmado: 'en_preparacion',
    en_preparacion: 'listo',
  }
  let coupon = ''
  let paymentMessage = ''
  let paymentAvailable = false
  let paymentModuleLoading = true
  let pendingCount = 0
  let selectedPendingStatus = new Set<string>()
  let analyticsConsent: AnalyticsConsent = 'pending'
  let showAnalyticsConsent = false

  function isValidGa4MeasurementId(): boolean {
    return /^G-[A-Z0-9]+$/i.test(GA4_MEASUREMENT_ID)
  }

  function initializeGoogleAnalytics(): void {
    if (analyticsConsent !== 'accepted' || !GA4_MEASUREMENT_ID) return
    if (!isValidGa4MeasurementId()) {
      console.error('El ID de medición de GA4 no tiene un formato válido.')
      return
    }

    const analyticsWindow = window as AnalyticsWindow
    if (!analyticsWindow.gtag) {
      analyticsWindow.dataLayer = analyticsWindow.dataLayer || []
      analyticsWindow.gtag = function () {
        analyticsWindow.dataLayer?.push(arguments)
      }
      analyticsWindow.gtag('js', new Date())

      const script = document.createElement('script')
      script.async = true
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_MEASUREMENT_ID)}`
      script.onerror = () => console.error('No se pudo cargar la etiqueta de Google Analytics 4.')
      document.head.appendChild(script)
    }
    analyticsWindow.gtag('config', GA4_MEASUREMENT_ID)
  }

  function trackAnalyticsEvent(name: 'sign_up' | 'purchase', parameters: Record<string, string> = {}): void {
    if (analyticsConsent !== 'accepted') return
    const analyticsWindow = window as AnalyticsWindow
    analyticsWindow.gtag?.('event', name, parameters)
  }

  function clearAnalyticsCookies(): void {
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0].trim()
      if (name === '_ga' || name.startsWith('_ga_')) {
        document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`
      }
    }
  }

  function setAnalyticsConsent(consent: Exclude<AnalyticsConsent, 'pending'>): void {
    analyticsConsent = consent
    localStorage.setItem(ANALYTICS_CONSENT_KEY, consent)
    showAnalyticsConsent = false
    if (consent === 'accepted') initializeGoogleAnalytics()
    else clearAnalyticsCookies()
  }

  function openAnalyticsPreferences(): void {
    if (isValidGa4MeasurementId()) showAnalyticsConsent = true
  }

  function readAnalyticsConsent(): void {
    if (!GA4_MEASUREMENT_ID) return
    if (!isValidGa4MeasurementId()) {
      console.error('El ID de medición de GA4 no tiene un formato válido.')
      return
    }

    const storedConsent = localStorage.getItem(ANALYTICS_CONSENT_KEY)
    if (storedConsent === 'accepted' || storedConsent === 'rejected') {
      analyticsConsent = storedConsent
      if (analyticsConsent === 'accepted') initializeGoogleAnalytics()
    } else {
      showAnalyticsConsent = true
    }
  }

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

  function canPayOrder(order: Pedido): boolean {
    return order.estado_pago === 'pendiente' && order.estado !== 'cancelado' && order.estado !== 'pagado'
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
    paymentMessage = ''
  }

  async function changeOrderStatus(order: Pedido): Promise<void> {
    if (userRole !== 'florista') return
    const nextStatus = siguienteEstado[order.estado]
    if (!nextStatus) return
    if (order.estado_pago !== 'pagado') {
      errorMessage = 'El pedido debe estar pagado antes de iniciar la preparación.'
      return
    }
    if (selectedPendingStatus.has(order.id)) return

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
      selectedPendingStatus = new Set([...selectedPendingStatus, order.id])
      try {
        await queueStatusChange(operation)
      } catch (error) {
        selectedPendingStatus.delete(order.id)
        selectedPendingStatus = new Set(selectedPendingStatus)
        const detail = error instanceof Error ? error.message : String(error)
        errorMessage = `No se pudo guardar el cambio sin conexión: ${detail}`
        return
      }
      pendingCount = (await listPendingStatus()).length
      errorMessage = `Cambio pendiente: el pedido #${order.numero} se guardó sin conexión.`
      return
    }

    errorMessage = ''
    const { data, error } = await supabase
      .from('pedidos')
      .update({ estado: nextStatus })
      .eq('id', order.id)
      .eq('estado', order.estado)
      .eq('estado_pago', 'pagado')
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
    if (userRole !== 'cliente' || order.estado !== 'recibido' || order.estado_pago !== 'pendiente') return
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
      .eq('estado_pago', 'pendiente')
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
    if (!navigator.onLine || !supabaseConfigured || userRole !== 'florista') return
    const operations = await listPendingStatus()
    let syncMessage = ''
    for (const operation of operations) {
      const { data: actual, error: actualError } = await supabase
        .from('pedidos')
        .select('estado, estado_pago')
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

      if (actual.estado_pago !== 'pagado') {
        await removePendingStatus(operation.id)
        selectedPendingStatus.delete(operation.pedidoId)
        selectedPendingStatus = new Set(selectedPendingStatus)
        syncMessage = `No se aplicó el cambio pendiente del pedido #${operation.numero}: primero debe registrarse el pago.`
        continue
      }

      const { data, error } = await supabase
        .from('pedidos')
        .update({ estado: operation.estadoNuevo })
        .eq('id', operation.pedidoId)
        .eq('estado', operation.estadoEsperado)
        .eq('estado_pago', 'pagado')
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
    pendingCount = (await listPendingStatus()).length
    await loadOrders()
    if (!errorMessage && syncMessage) errorMessage = syncMessage
  }

  function handlePaymentCompleted(event: Event): Promise<void> {
    const detail = (event as CustomEvent<{ pedido: string }>).detail
    if (!detail?.pedido) return Promise.resolve()
    const order = orders.find((item) => item.numero === Number(detail.pedido))
    if (!order || userRole !== 'cliente' || !canPayOrder(order)) {
      paymentMessage = 'Este pedido no está disponible para pago.'
      return Promise.resolve()
    }
    return registerOrderPayment(order)
  }

  async function registerOrderPayment(order: Pedido): Promise<void> {
    if (userRole !== 'cliente' || !canPayOrder(order)) {
      paymentMessage = 'El pago solo está disponible para pedidos propios pendientes de pago.'
      return
    }
    const { data, error } = await supabase
      .from('pedidos')
      .update({ estado_pago: 'pagado' })
      .eq('id', order.id)
      .eq('estado', order.estado)
      .eq('estado_pago', 'pendiente')
      .select('*, cliente:clientes(*), ramo:ramos(*), personalizacion:personalizaciones(*), detalle_pedido:detalles_pedido(*)')
      .maybeSingle()
    if (!error && data) {
      orders = orders.map((current) => current.id === order.id ? data as Pedido : current)
      if (selectedOrder?.id === order.id) selectedOrder = data as Pedido
      await registrarEventoEmbudo('completado', order.id)
      trackAnalyticsEvent('purchase', { currency: 'USD' })
      paymentMessage = `Pago aprobado. La florista ya puede iniciar el pedido #${order.numero}.`
    } else if (error) {
      paymentMessage = `El módulo aprobó la prueba, pero no se registró el pago: ${error.message}`
    } else {
      paymentMessage = 'El pedido cambió durante el pago. No se registró el pago; verifica el estado actualizado.'
      await loadOrders()
      if (selectedOrder?.id === order.id) {
        selectedOrder = orders.find((current) => current.id === order.id) || null
      }
    }
  }

  function handlePaymentRejected(event: Event): void {
    const detail = (event as CustomEvent<{ mensaje?: string }>).detail
    paymentMessage = detail?.mensaje || 'El pago fue rechazado.'
  }

  async function registrarEventoEmbudo(etapa: 'llegada' | 'registro' | 'completado', pedidoId?: string): Promise<void> {
    if (!supabaseConfigured) return
    const { data: sessionData } = await supabase.auth.getSession()
    const userId = sessionData.session?.user.id
    if (!userId) return
    const params = new URLSearchParams(window.location.search)
    const source = params.get('ref') || params.get('utm_source') || 'directo'
    const row: Record<string, unknown> = {
      usuario_id: userId,
      origen: source,
      pedido_id: pedidoId,
    }
    if (etapa === 'llegada') row.llego_en = new Date().toISOString()
    if (etapa === 'registro') row.registro_en = new Date().toISOString()
    if (etapa === 'completado') {
      row.completo_en = new Date().toISOString()
      row.cupon_usado = localStorage.getItem('roses-lolas.cupon') || null
    }
    const { error } = await supabase.from('eventos_embudo').insert(row)
    if (error) console.error(`No se pudo registrar el evento de embudo "${etapa}".`, error)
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

  async function signIn() {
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
        await registrarEventoEmbudo('llegada')
        await loadOrders()
      }
    }
    submittingAuth = false
  }

  async function signUp() {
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
    } else {
      if (data.user) trackAnalyticsEvent('sign_up', { method: 'email' })
      if (data.session) {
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
    }
    submittingAuth = false
  }

  async function signOut() {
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

    await loadOrders()
  }

  onMount(async () => {
    offlineMode = !navigator.onLine
    window.addEventListener('offline', () => offlineMode = true)
    window.addEventListener('online', () => offlineMode = false)
    readOrderFilter()
    readAnalyticsConsent()
    coupon = new URLSearchParams(window.location.search).get('ref') ? 'BIENVENIDA10' : ''
    if (coupon) localStorage.setItem('roses-lolas.cupon', coupon)
    else coupon = localStorage.getItem('roses-lolas.cupon') || ''
    pendingCount = (await listPendingStatus()).length
    window.addEventListener('online', syncPendingStatus)
    loadPaymentModule()
      .then(() => {
        paymentAvailable = true
        paymentModuleLoading = false
      })
      .catch((error: unknown) => {
        console.warn('El módulo de pago no está disponible.', error)
        paymentAvailable = false
        paymentModuleLoading = false
        paymentMessage = 'El pago no está disponible ahora'
      })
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
  {#if offlineMode}
    <p class="offline-note" role="status">Sin conexión: se muestra la última copia disponible de la aplicación.</p>
  {/if}
  <div class="page-heading">
    <div>
      <p class="eyebrow">Panel de trabajo</p>
      <h1>{userRole === 'cliente' ? 'Mis pedidos' : 'Pedidos por preparar'}</h1>
    </div>
    <p>{userRole === 'florista' ? 'Consulta todos los pedidos y avanza su preparación.' : 'Consulta de forma privada los pedidos de tu cuenta.'}</p>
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
    {#if !sessionUserId && !loading}<p class="state-note">Inicia sesión para consultar tus pedidos.</p>{/if}
    {#if sessionUserId && !userRole && !loading}<p class="state-note">No se pudo cargar el rol de esta cuenta.</p>{/if}
    {#if loading}<p class="state-note">Cargando datos desde Supabase...</p>{/if}
    {#if errorMessage}<p class="error-message" role="alert">{errorMessage}</p>{/if}
    {#if sessionUserId && userRole && !loading && !errorMessage && orders.length === 0}<p class="state-note">No hay pedidos registrados todavía.</p>{/if}
    {#if !loading && !errorMessage && orders.length > 0 && filteredOrders.length === 0}<p class="state-note">Ningún pedido coincide con el filtro.</p>{/if}
    {#if filteredOrders.length > 0}
      <div class="tabla-scroll">
        <table>
          <caption>Pedidos cargados desde la tabla pedidos</caption>
          <thead><tr><th>N.º</th><th>Ramo personalizado</th><th>Estado</th><th>Acción</th></tr></thead>
          <tbody>
            {#each filteredOrders as order}
              <tr>
                <th scope="row">{order.numero}</th>
                <td>{order.ramo?.tamano} · {order.ramo?.flores}<br /><small>{order.personalizacion?.ocasion} · {order.personalizacion?.colores}</small></td>
                <td>
                  <span class="status-badge">{order.estado.replace('_', ' ')}</span><br />
                  <small>Pago: {order.estado_pago === 'pagado' ? 'pagado' : 'pendiente'}</small>
                </td>
                <td>
                  <button class="link-button" type="button" on:click={() => showOrder(order)}>Ver detalle</button>
                  {#if userRole === 'florista' && selectedPendingStatus.has(order.id)}
                    <small class="pending-note">Cambio pendiente; espera la sincronización.</small>
                  {:else if userRole === 'florista' && order.estado_pago === 'pagado' && siguienteEstado[order.estado]}
                    <button class="link-button" type="button" on:click={() => changeOrderStatus(order)}>
                      Pasar a {siguienteEstado[order.estado]?.replace('_', ' ')}
                    </button>
                  {:else if userRole === 'florista' && order.estado_pago !== 'pagado' && siguienteEstado[order.estado]}
                    <small>Esperando el pago antes de iniciar.</small>
                  {/if}
                  {#if userRole === 'cliente' && order.estado === 'recibido' && order.estado_pago === 'pendiente'}
                    <button class="link-button" type="button" on:click={() => cancelOrder(order)} disabled={offlineMode}>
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
    {#if selectedOrder && userRole === 'cliente' && canPayOrder(selectedOrder)}
      {#if paymentModuleLoading}
        <p class="state-note" role="status">Cargando el módulo de pago...</p>
      {:else if paymentAvailable}
        <p class="state-note">Al pagar, el pedido no se podrá cancelar y no se realizan devoluciones.</p>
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
    {:else if selectedOrder && userRole === 'cliente' && selectedOrder.estado_pago === 'pagado'}
      <p class="state-note">Pago confirmado. La florista puede iniciar o continuar la preparación.</p>
    {:else if selectedOrder && userRole === 'cliente' && selectedOrder.estado === 'cancelado'}
      <p class="state-note">Este pedido está cancelado y no admite pago.</p>
    {:else if selectedOrder && userRole === 'cliente'}
      <p class="state-note">Este pedido no está disponible para pago.</p>
    {:else if selectedOrder && userRole === 'florista'}
      <p class="state-note">
        {selectedOrder.estado_pago === 'pagado'
          ? 'Pago confirmado. Puedes iniciar o continuar la preparación desde el listado.'
          : 'El pedido está pendiente de pago. No se puede iniciar la preparación.'}
      </p>
    {:else}
      <p class="state-note">Inicia sesión y abre el detalle de un pedido para consultar su pago.</p>
    {/if}
    {#if paymentMessage}<p class="success-message" role="status">{paymentMessage}</p>{/if}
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
        <p><strong>Pago:</strong> {selectedOrder.estado_pago === 'pagado' ? 'Pagado' : 'Pendiente'}</p>
        <p><strong>Personalización:</strong> {selectedOrder.personalizacion?.ocasion}; colores {selectedOrder.personalizacion?.colores}; {selectedOrder.personalizacion?.envoltura}</p>
        <p><strong>Dedicatoria:</strong> {selectedOrder.personalizacion?.dedicatoria || 'Sin dedicatoria'}</p>
        <p><strong>Detalles:</strong> {selectedOrder.detalle_pedido?.preferencias}</p>
        <p><strong>Observaciones:</strong> {selectedOrder.detalle_pedido?.observaciones}</p>
      </div>
    </section>
  {/if}

  <section id="sesion" class="auth-section spotlight-card" aria-labelledby="titulo-sesion">
    <div class="section-heading"><div><p class="eyebrow">Acceso</p><h2 id="titulo-sesion">Sesión de usuario</h2></div>{#if sessionEmail}<button class="secondary-button" type="button" on:click={signOut}>Cerrar sesión</button>{/if}</div>
    {#if sessionEmail}
      <p class="state-note">Sesión iniciada como <strong>{sessionEmail}</strong> · Rol: <strong>{userRole || 'sin asignar'}</strong></p>
    {:else}
      <form class="auth-form" on:submit|preventDefault={signIn}>
        <label for="correo-sesion">Correo</label><input id="correo-sesion" type="email" bind:value={email} required />
        <label for="clave-sesion">Contraseña</label><input id="clave-sesion" type="password" bind:value={password} required />
        <label for="acepta-contacto"><input id="acepta-contacto" type="checkbox" bind:checked={wantsContact} /> ¿Podemos escribirte para una pregunta corta sobre tu experiencia? (opcional)</label>
        <button type="submit" disabled={submittingAuth}>{submittingAuth ? 'Procesando...' : 'Iniciar sesión'}</button>
        <button type="button" on:click={signUp} disabled={submittingAuth}>Registrarme</button>
        <p class="state-note">Las cuentas nuevas son clientes. El rol florista lo asigna una persona administradora en Supabase.</p>
      </form>
    {/if}
    {#if authMessage}<p class="success-message" role="status">{authMessage}</p>{/if}
  </section>

  {#key sessionUserId || 'sin-sesion'}
    <Formulario {sessionEmail} {sessionUserId} {userRole} onCreate={addOrder} />
  {/key}
</main>

{#if showAnalyticsConsent}
  <aside class="analytics-consent" aria-label="Preferencias de analítica">
    <h2>¿Permites la analítica?</h2>
    <p>Google Analytics 4 ayuda a medir visitas y uso. Solo se carga si aceptas. No se envían nombres, correos, teléfonos ni datos de pedidos. Puedes cambiar esta decisión después.</p>
    <div class="analytics-consent-actions">
      <button type="button" on:click={() => setAnalyticsConsent('accepted')}>Aceptar analítica</button>
      <button class="secondary-button" type="button" on:click={() => setAnalyticsConsent('rejected')}>Rechazar</button>
    </div>
  </aside>
{/if}

<footer>
  <p><strong>Roses Lolas</strong> · Datos administrados con Supabase</p>
  {#if isValidGa4MeasurementId()}
    <button class="secondary-button" type="button" on:click={openAnalyticsPreferences}>Preferencias de analítica</button>
  {/if}
</footer>
