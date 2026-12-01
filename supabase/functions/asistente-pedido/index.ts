import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const ocasiones = ['Cumpleaños', 'Aniversario', 'Felicitación', 'Condolencias', 'Otra ocasión']
const tamanos = ['Pequeño', 'Mediano', 'Grande']
const envolturas = ['Papel kraft', 'Papel decorativo', 'Canasta', 'Sin envoltura especial']

function textoOpcion(value: unknown, options: string[], fallback: string): string {
  if (typeof value !== 'string') return fallback
  const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()
  return options.find((option) => normalize(option) === normalize(value)) || fallback
}

function textoSeguro(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { texto = '', imageBase64, mimeType } = await request.json()
    const apiKey = Deno.env.get('GEMINI_API_KEY')
    if (!apiKey) {
      return new Response(JSON.stringify({ error: 'La función no tiene configurada la clave del proveedor.' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const parts: Array<Record<string, unknown>> = [{
      text: `Diseña una propuesta completa de ramo para regalo usando la petición y, si existe, la imagen.
Devuelve únicamente un JSON con estas claves: flores, colores, ocasion, preferencias, tamano, follaje, extras, envoltura, dedicatoria, observaciones.
Las claves ocasion, tamano y envoltura deben usar exactamente una de estas opciones:
- ocasion: Cumpleaños, Aniversario, Felicitación, Condolencias, Otra ocasión.
- tamano: Pequeño, Mediano, Grande.
- envoltura: Papel kraft, Papel decorativo, Canasta, Sin envoltura especial.
Propón un tamaño, follaje y envoltura apropiados; usa Mediano, Eucalipto y Papel decorativo si faltan pistas.
Completa flores, colores y preferencias con una propuesta concreta y útil. Incluye extras adecuados para un regalo y una dedicatoria breve y genérica que corresponda a la ocasión. No inventes nombres, datos de contacto, direcciones ni precios. Deja observaciones vacío salvo que la persona haya indicado una instrucción concreta.
Si no se indica la ocasión, usa Otra ocasión.
Petición: ${texto}`,
    }]

    if (imageBase64 && mimeType) {
      parts.push({ inlineData: { mimeType, data: imageBase64 } })
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      },
    )

    if (!response.ok) {
      throw new Error(`Proveedor IA respondió ${response.status}`)
    }

    const result = await response.json()
    const text = result.candidates?.[0]?.content?.parts?.[0]?.text || '{}'
    const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/, '').trim()
    const raw = JSON.parse(cleaned) as Record<string, unknown>
    const proposal = {
      flores: textoSeguro(raw.flores, 'Flores mixtas de temporada'),
      colores: textoSeguro(raw.colores, 'Colores armoniosos'),
      ocasion: textoOpcion(raw.ocasion, ocasiones, 'Otra ocasión'),
      preferencias: textoSeguro(raw.preferencias, 'Ramo equilibrado con acabado cuidado para regalo'),
      tamano: textoOpcion(raw.tamano, tamanos, 'Mediano'),
      follaje: textoSeguro(raw.follaje, 'Eucalipto'),
      extras: textoSeguro(raw.extras, 'Tarjeta pequeña y lazo decorativo'),
      envoltura: textoOpcion(raw.envoltura, envolturas, 'Papel decorativo'),
      dedicatoria: textoSeguro(raw.dedicatoria, 'Con cariño, que este día sea muy especial.'),
      observaciones: textoSeguro(raw.observaciones),
    }
    return new Response(JSON.stringify(proposal), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : 'No se pudo procesar la solicitud.',
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
