import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
      text: `Convierte la petición de floristería en JSON con exactamente estas claves:
flores, colores, ocasion, preferencias.
No agregues texto fuera del JSON.
Si no puedes deducir un campo usa "".
Petición: ${texto}`,
    }]

    if (imageBase64 && mimeType) {
      parts.push({ inlineData: { mimeType, data: imageBase64 } })
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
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
    const proposal = JSON.parse(cleaned)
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
