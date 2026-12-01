import './modulo-pago'

const listaEventos = document.querySelector<HTMLUListElement>('#eventos')
const modulo = document.querySelector('modulo-pago')

if (!listaEventos || !modulo) {
  throw new Error('No se encontró el área de demostración del módulo de pago.')
}

for (const nombreEvento of ['pago-completado', 'pago-rechazado']) {
  modulo.addEventListener(nombreEvento, (event) => {
    const fila = document.createElement('li')
    fila.textContent = `${nombreEvento}: ${JSON.stringify((event as CustomEvent).detail)}`
    listaEventos.append(fila)
  })
}
