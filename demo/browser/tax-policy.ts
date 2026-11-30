import { element } from './dom';

class TaxPolicy extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        :host { display: block; margin-top: 0.8rem; }
        button {
          background: white; border: 1px solid #116450; border-radius: 0.35rem;
          color: #116450; cursor: pointer; font: inherit; padding: 0.35rem 0.55rem;
        }
        p { margin: 0.5rem 0 0; }
      </style>
      <button type="button" aria-expanded="false" aria-controls="policy">Calculation policy</button>
      <p id="policy" hidden>Sales tax is rounded to the nearest cent per invoice.</p>
    `;

    const button = element<HTMLButtonElement>('button', root);
    const policy = element('#policy', root);
    button.addEventListener('click', () => {
      policy.hidden = !policy.hidden;
      button.setAttribute('aria-expanded', String(!policy.hidden));
    });
  }
}

customElements.define('tax-policy', TaxPolicy);
