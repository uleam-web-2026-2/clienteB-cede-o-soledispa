<script lang="ts">
  import { onMount } from 'svelte'
  import type { Pedido, RolUsuario } from './tipos'
  import { supabase } from './lib/supabase'

  type AiProposal = {
    flores: string
    colores: string
    ocasion: string
    preferencias: string
    tamano: string
    follaje: string
    extras: string
    envoltura: string
    dedicatoria: string
    observaciones: string
  }

  export let sessionEmail = ''
  export let sessionUserId: string | null = null
  export let userRole: RolUsuario | null = null
  export let localDemoMode = false
  export let offlineMode = false
  export let onCreate: (order: {
    cliente: Omit<NonNullable<Pedido['cliente']>, 'id' | 'creado_en'>
    ramo: Omit<NonNullable<Pedido['ramo']>, 'id' | 'creado_en'>
    personalizacion: Omit<NonNullable<Pedido['personalizacion']>, 'id' | 'pedido_id' | 'creado_en'>
    detalle_pedido: Omit<NonNullable<Pedido['detalle_pedido']>, 'id' | 'pedido_id' | 'creado_en'>
  }) => Promise<void>

  let formData = {
    nombre: '',
    correo: '',
    telefono: '',
    tamano: '',
    flores: '',
    follaje: '',
    extras: '',
    ocasion: '',
    colores: '',
    envoltura: '',
    dedicatoria: '',
    preferencias: '',
    observaciones: '',
  }
  let submitted = false
  let attemptedSubmit = false
  let submitError = ''
  let needsSignIn = false
  let draftRestored = false
  let aiText = ''
  let aiError = ''
  let aiLoading = false
  let aiImage: File | null = null
  let aiProposal: AiProposal | null = null
  const DRAFT_KEY = 'roses-lolas.nuevo-pedido.borrador'
  const GUEST_DRAFT_KEY = `${DRAFT_KEY}.invitado`
  const LOCAL_DEMO_DRAFT_KEY = `${DRAFT_KEY}.local-demo`
  $: hasNombre = Boolean(formData.nombre.trim())
  $: hasCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.correo.trim())
  $: hasTamano = Boolean(formData.tamano)
  $: hasFlores = Boolean(formData.flores.trim())
  $: hasOccasion = Boolean(formData.ocasion)
  $: hasColors = Boolean(formData.colores.trim())
  $: hasWrapping = Boolean(formData.envoltura)
  $: hasPreferences = Boolean(formData.preferencias.trim())

  function currentDraftKey(): string {
    if (sessionUserId && userRole === 'cliente') {
      const prefix = localDemoMode ? LOCAL_DEMO_DRAFT_KEY : DRAFT_KEY
      return `${prefix}.${sessionUserId}`
    }
    return localDemoMode ? `${LOCAL_DEMO_DRAFT_KEY}.invitado` : GUEST_DRAFT_KEY
  }

  function saveDraft(): void {
    if (userRole === 'florista') return
    sessionStorage.setItem(currentDraftKey(), JSON.stringify(formData))
  }

  function restoreDraft(): void {
    if (sessionUserId && userRole !== 'cliente') return
    if (localDemoMode) {
      const key = currentDraftKey()
      const stored = sessionStorage.getItem(key)
      if (stored === null) return
      try {
        formData = { ...formData, ...(JSON.parse(stored) as Partial<typeof formData>) }
        draftRestored = true
      } catch (error) {
        console.error(error)
        sessionStorage.removeItem(key)
      }
      return
    }
    const userDraftKey = sessionUserId ? `${DRAFT_KEY}.${sessionUserId}` : null
    const userDraft = userDraftKey ? sessionStorage.getItem(userDraftKey) : null
    const guestDraft = sessionStorage.getItem(GUEST_DRAFT_KEY)
    const stored = userDraft || guestDraft
    if (stored === null) return
    try {
      const draft = JSON.parse(stored) as Partial<typeof formData>
      formData = { ...formData, ...draft }
      draftRestored = true
      if (sessionUserId && userDraftKey && !userDraft && guestDraft) {
        sessionStorage.setItem(userDraftKey, guestDraft)
        sessionStorage.removeItem(GUEST_DRAFT_KEY)
      }
    } catch (error) {
      console.error(error)
      if (userDraftKey && userDraft) sessionStorage.removeItem(userDraftKey)
      if (guestDraft) sessionStorage.removeItem(GUEST_DRAFT_KEY)
    }
  }

  function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
  }

  async function solicitarPropuesta(): Promise<void> {
    aiLoading = true
    aiError = ''
    aiProposal = null
    try {
      let imageBase64: string | undefined
      let mimeType: string | undefined
      if (aiImage) {
        const dataUrl = await fileToDataUrl(aiImage)
        imageBase64 = dataUrl.split(',')[1]
        mimeType = aiImage.type
      }
      const { data, error } = await supabase.functions.invoke('asistente-pedido', {
        body: { texto: aiText.trim(), imageBase64, mimeType },
      })
      if (error) throw error
      aiProposal = data as AiProposal
    } catch (error) {
      aiError = error instanceof Error
        ? `La propuesta con IA no está disponible. Puedes completar el formulario a mano. (${error.message})`
        : 'La propuesta con IA no está disponible. Puedes completar el formulario a mano.'
    } finally {
      aiLoading = false
    }
  }

  function confirmarPropuesta(): void {
    if (!aiProposal) return
    formData = {
      ...formData,
      correo: formData.correo || sessionEmail,
      tamano: aiProposal.tamano,
      flores: aiProposal.flores,
      follaje: aiProposal.follaje,
      extras: aiProposal.extras,
      ocasion: aiProposal.ocasion,
      colores: aiProposal.colores,
      envoltura: aiProposal.envoltura,
      dedicatoria: aiProposal.dedicatoria,
      preferencias: aiProposal.preferencias,
      observaciones: aiProposal.observaciones,
    }
    saveDraft()
    aiProposal = null
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    submitted = false
    attemptedSubmit = true
    submitError = ''
    needsSignIn = false
    if (!hasNombre || !hasCorreo || !hasTamano || !hasFlores || !hasOccasion || !hasColors || !hasWrapping || !hasPreferences) return
    saveDraft()

    if (!sessionEmail || !sessionUserId) {
      needsSignIn = true
      submitError = 'Inicia sesión o regístrate para guardar el pedido. Conservamos los datos de este formulario.'
      return
    }
    if (userRole !== 'cliente') {
      submitError = 'Solo una cuenta de cliente puede crear un pedido.'
      return
    }

    try {
      await onCreate({
        cliente: { usuario_id: sessionUserId, nombre: formData.nombre.trim(), correo: formData.correo.trim(), telefono: formData.telefono.trim() },
        ramo: { usuario_id: sessionUserId, tamano: formData.tamano, flores: formData.flores.trim(), follaje: formData.follaje.trim(), extras: formData.extras.trim() },
        personalizacion: { ocasion: formData.ocasion, colores: formData.colores.trim(), envoltura: formData.envoltura, dedicatoria: formData.dedicatoria.trim() },
        detalle_pedido: { preferencias: formData.preferencias.trim(), observaciones: formData.observaciones.trim(), instrucciones_armado: formData.extras.trim() },
      })
      sessionStorage.removeItem(currentDraftKey())
      if (!localDemoMode) sessionStorage.removeItem(GUEST_DRAFT_KEY)
      formData = {
        nombre: '', correo: '', telefono: '', tamano: '', flores: '', follaje: '',
        extras: '', ocasion: '', colores: '', envoltura: '', dedicatoria: '',
        preferencias: '', observaciones: '',
      }
      draftRestored = false
      attemptedSubmit = false
      submitted = true
    } catch (error) {
      submitError = error instanceof Error ? error.message : 'No se pudo crear el pedido.'
    }
  }

  onMount(restoreDraft)
</script>

<section id="nuevo-pedido" class="form-section spotlight-card" data-glow aria-labelledby="titulo-formulario">
  <div class="section-heading"><div><p class="eyebrow">Cliente comprador</p><h2 id="titulo-formulario">Nuevo pedido</h2></div><p class="state-note">Estado inicial: <strong>recibido</strong></p></div>
  {#if userRole === 'florista'}
    <p class="state-note">La cuenta florista puede consultar y actualizar pedidos, pero no crear pedidos de cliente.</p>
  {:else if sessionEmail && userRole !== 'cliente'}
    <p class="state-note">No se pudo determinar el rol de la cuenta. Cierra sesión y vuelve a ingresar.</p>
  {:else}
  {#if !sessionEmail}<p class="state-note">Puedes completar el formulario sin iniciar sesión; te pediremos acceder para guardarlo.</p>{/if}
  {#if draftRestored}<p class="success-message" role="status">Recuperamos el borrador de este formulario. Revísalo antes de guardarlo.</p>{/if}
  <form on:submit={handleSubmit} on:input={saveDraft} novalidate>
    <fieldset class="ai-assistant">
      <legend>Asistente con inteligencia artificial</legend>
      <div class="form-grid">
        <div class="form-field form-field-wide">
          <label for="ia-texto">Describe el ramo que necesitas</label>
          <textarea id="ia-texto" bind:value={aiText} rows="3" placeholder="Ramo de rosas rojas para aniversario"></textarea>
        </div>
        <div class="form-field form-field-wide">
          <label for="ia-foto">Foto opcional de una referencia</label>
          <input id="ia-foto" type="file" accept="image/*" capture="environment" on:change={(event) => aiImage = (event.currentTarget as HTMLInputElement).files?.[0] || null} />
        </div>
      </div>
      {#if offlineMode}<p class="state-note" role="status">El asistente de IA requiere conexión; puedes completar este formulario manualmente.</p>{/if}
      <button type="button" on:click={solicitarPropuesta} disabled={offlineMode || aiLoading || (!aiText.trim() && !aiImage)}>
        {aiLoading ? 'Consultando...' : 'Proponer datos'}
      </button>
      {#if aiError}<p class="error-message" role="alert">{aiError}</p>{/if}
      {#if aiProposal}
        <div class="ai-proposal" role="region" aria-label="Propuesta de inteligencia artificial">
          <p><strong>Ramo:</strong> {aiProposal.tamano} · {aiProposal.flores} · {aiProposal.colores} · {aiProposal.ocasion}</p>
          <p><strong>Follaje:</strong> {aiProposal.follaje} · <strong>Envoltura:</strong> {aiProposal.envoltura}</p>
          <p><strong>Extras:</strong> {aiProposal.extras} · <strong>Dedicatoria sugerida:</strong> {aiProposal.dedicatoria}</p>
          <p><strong>Detalles:</strong> {aiProposal.preferencias}</p>
          <button type="button" on:click={confirmarPropuesta}>Confirmar propuesta</button>
        </div>
      {/if}
    </fieldset>
    <div class="form-grid">
      <div class="form-field"><label for="nombre">Nombre del cliente</label><input id="nombre" bind:value={formData.nombre} required aria-invalid={attemptedSubmit && !hasNombre} aria-describedby={attemptedSubmit && !hasNombre ? 'error-nombre' : undefined} />{#if attemptedSubmit && !hasNombre}<p id="error-nombre" class="error-message">Escribe el nombre.</p>{/if}</div>
      <div class="form-field"><label for="correo">Correo</label><input id="correo" type="email" bind:value={formData.correo} required aria-invalid={attemptedSubmit && !hasCorreo} aria-describedby={attemptedSubmit && !hasCorreo ? 'error-correo' : undefined} />{#if attemptedSubmit && !hasCorreo}<p id="error-correo" class="error-message">Escribe un correo válido.</p>{/if}</div>
      <div class="form-field"><label for="telefono">Teléfono (opcional)</label><input id="telefono" bind:value={formData.telefono} /></div>
      <div class="form-field"><label for="tamano">Tamaño del ramo</label><select id="tamano" bind:value={formData.tamano} required aria-invalid={attemptedSubmit && !hasTamano} aria-describedby={attemptedSubmit && !hasTamano ? 'error-tamano' : undefined}><option value="" disabled>Selecciona un tamaño</option><option>Pequeño</option><option>Mediano</option><option>Grande</option></select>{#if attemptedSubmit && !hasTamano}<p id="error-tamano" class="error-message">Selecciona el tamaño.</p>{/if}</div>
      <div class="form-field"><label for="flores">Flores</label><input id="flores" bind:value={formData.flores} placeholder="Rosas rojas" required aria-invalid={attemptedSubmit && !hasFlores} aria-describedby={attemptedSubmit && !hasFlores ? 'error-flores' : undefined} />{#if attemptedSubmit && !hasFlores}<p id="error-flores" class="error-message">Escribe las flores.</p>{/if}</div>
      <div class="form-field"><label for="follaje">Follaje</label><input id="follaje" bind:value={formData.follaje} placeholder="Eucalipto" /></div>
      <div class="form-field"><label for="ocasion">Ocasión</label><select id="ocasion" bind:value={formData.ocasion} required aria-invalid={attemptedSubmit && !hasOccasion} aria-describedby={attemptedSubmit && !hasOccasion ? 'error-ocasion' : undefined}><option value="" disabled>Selecciona una ocasión</option><option>Cumpleaños</option><option>Aniversario</option><option>Felicitación</option><option>Condolencias</option><option>Otra ocasión</option></select>{#if attemptedSubmit && !hasOccasion}<p id="error-ocasion" class="error-message">Selecciona la ocasión.</p>{/if}</div>
      <div class="form-field"><label for="colores">Colores preferidos</label><input id="colores" bind:value={formData.colores} placeholder="Rosado y blanco" required aria-invalid={attemptedSubmit && !hasColors} aria-describedby={attemptedSubmit && !hasColors ? 'error-colores' : undefined} />{#if attemptedSubmit && !hasColors}<p id="error-colores" class="error-message">Escribe los colores.</p>{/if}</div>
      <div class="form-field"><label for="envoltura">Envoltura</label><select id="envoltura" bind:value={formData.envoltura} required aria-invalid={attemptedSubmit && !hasWrapping} aria-describedby={attemptedSubmit && !hasWrapping ? 'error-envoltura' : undefined}><option value="" disabled>Selecciona una envoltura</option><option>Papel kraft</option><option>Papel decorativo</option><option>Canasta</option><option>Sin envoltura especial</option></select>{#if attemptedSubmit && !hasWrapping}<p id="error-envoltura" class="error-message">Selecciona la envoltura.</p>{/if}</div>
      <div class="form-field"><label for="dedicatoria">Dedicatoria (opcional)</label><input id="dedicatoria" bind:value={formData.dedicatoria} /></div>
      <div class="form-field form-field-wide"><label for="preferencias">Detalles del pedido</label><textarea id="preferencias" bind:value={formData.preferencias} rows="3" placeholder="Preferencias o flores que deben evitarse" required aria-invalid={attemptedSubmit && !hasPreferences} aria-describedby={attemptedSubmit && !hasPreferences ? 'error-preferencias' : undefined}></textarea>{#if attemptedSubmit && !hasPreferences}<p id="error-preferencias" class="error-message">Describe los detalles.</p>{/if}</div>
      <div class="form-field form-field-wide"><label for="observaciones">Observaciones (opcional)</label><textarea id="observaciones" bind:value={formData.observaciones} rows="2"></textarea></div>
      <div class="form-field form-field-wide"><label for="extras">Extras e instrucciones de armado</label><input id="extras" bind:value={formData.extras} placeholder="Tarjeta pequeña, lazo..." /></div>
    </div>
    <button type="submit">Crear pedido</button>
    {#if submitted}
      <p class="success-message" role="status">
        {localDemoMode ? 'Pedido de prueba guardado en este dispositivo; no se envió a Supabase.' : 'Pedido creado y guardado en Supabase.'}
      </p>
    {/if}
    {#if submitError}
      <p class="error-message" role="alert">
        {submitError}
        {#if needsSignIn}<a href="#sesion">Iniciar sesión</a>{/if}
      </p>
    {/if}
  </form>
  {/if}
</section>
