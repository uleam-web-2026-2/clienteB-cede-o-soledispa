import { LitElement, css, html } from 'lit'
import { customElement, property, state } from 'lit/decorators.js'

@customElement('modulo-pago')
export class ModuloPago extends LitElement {
  @property({ type: Number }) monto = 0
  @property({ type: String }) pedido = ''
  @property({ type: String }) cupon = ''

  @state() private tarjeta = ''
  @state() private estado: 'formulario' | 'procesando' | 'aprobado' | 'rechazado' = 'formulario'

  private get montoFinal(): number {
    const monto = Number(this.monto)
    const valido = this.cupon.trim().toUpperCase() === 'BIENVENIDA10'
    return valido ? Math.round(monto * 0.9 * 100) / 100 : monto
  }

  private async pagar(event: SubmitEvent): Promise<void> {
    event.preventDefault()
    this.estado = 'procesando'
    await new Promise((resolve) => window.setTimeout(resolve, 700))

    const limpia = this.tarjeta.replace(/\s/g, '')
    if (limpia === '4242424242424242') {
      this.estado = 'aprobado'
      this.dispatchEvent(new CustomEvent('pago-completado', {
        bubbles: true,
        composed: true,
        detail: { pedido: this.pedido, monto: this.montoFinal, cupon: this.cupon },
      }))
    } else {
      this.estado = 'rechazado'
      this.dispatchEvent(new CustomEvent('pago-rechazado', {
        bubbles: true,
        composed: true,
        detail: { pedido: this.pedido, mensaje: 'El pago fue rechazado.' },
      }))
    }
  }

  static styles = css`
    :host { display: block; max-width: 28rem; }
    form { display: grid; gap: 0.75rem; }
    label { display: grid; gap: 0.35rem; font-weight: 700; }
    input, button { min-height: 2.8rem; border-radius: 0.5rem; font: inherit; }
    input { padding: 0.65rem 0.75rem; border: 1px solid #a99b95; }
    button { border: 1px solid #631f41; background: #631f41; color: white; cursor: pointer; font-weight: 700; }
    button:focus-visible, input:focus-visible { outline: 3px solid #631f41; outline-offset: 2px; }
    .resumen { display: grid; gap: 0.25rem; padding: 0.75rem; border: 1px solid #ded6dd; }
  `

  render() {
    return html`
      <section aria-labelledby="titulo-pago">
        <h3 id="titulo-pago">Pago de prueba</h3>
        ${this.estado === 'procesando'
          ? html`<p role="status">Procesando el pago...</p>`
          : this.estado === 'aprobado'
            ? html`<p role="status">Pago aprobado. Pedido ${this.pedido}.</p>`
            : this.estado === 'rechazado'
              ? html`<p role="alert">Pago rechazado. Prueba otra tarjeta.</p>`
              : html`
                <div class="resumen">
                  <strong>Pedido: ${this.pedido}</strong>
                  ${this.cupon ? html`<span>Cupón aplicado: ${this.cupon}</span>` : null}
                  <span>Total: $${this.montoFinal.toFixed(2)}</span>
                </div>
                <form @submit=${this.pagar}>
                  <label for="tarjeta">Número de tarjeta de prueba
                    <input id="tarjeta" name="tarjeta" required inputmode="numeric"
                      autocomplete="off" pattern="[0-9 ]{15,19}"
                      .value=${this.tarjeta} @input=${(event: InputEvent) => {
                        this.tarjeta = (event.currentTarget as HTMLInputElement).value
                      }} />
                  </label>
                  <button type="submit">Pagar $${this.montoFinal.toFixed(2)}</button>
                </form>
              `}
      </section>
    `
  }
}
