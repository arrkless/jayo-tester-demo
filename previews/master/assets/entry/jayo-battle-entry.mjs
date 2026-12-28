import './jayo-unboxing.mjs?v=front-face-1';

/**
 * Mandatory prototype entry flow: mystery package → boxed Haaland → fight.
 * The host grants the fixed free demo collectible; no purchase or real prize.
 */
class JayoBattleEntry extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `
      <style>
        :host {display:grid;place-items:center;min-height:100dvh;background:#000;color:#fff;
          font-family:inherit;padding:24px;box-sizing:border-box}
        .entry {display:grid;justify-items:center;width:min(100%,520px);gap:12px}
        jayo-unboxing {display:block;width:100%}
        button {font:inherit;font-weight:800;background:#b7f334;color:#11180a;border:0;
          min-height:48px;min-width:min(100%,250px);padding:12px 26px;border-radius:8px;cursor:pointer}
        button:focus-visible {outline:2px solid white;outline-offset:5px}
        button:disabled {cursor:wait;opacity:.65}
        button[hidden] {display:none}
        .name {margin:0;font-size:1.25rem;line-height:1.3;text-align:center;font-weight:800}
        .name[hidden] {display:none}
        .tagline {font-size:15px;color:#c5c5c5;margin:0;text-align:center}
        .rarity {font-size:12px;text-transform:uppercase;letter-spacing:2px;color:#ffc65a;display:block;margin-bottom:6px}
        .claim-note {font-size:14px;color:#b7f334;display:block;font-weight:500;margin-top:6px}
        .title {font-size:22px;line-height:1.2;font-weight:800;margin:0;text-align:center}
        .error {color:#ffad9c;max-width:420px;text-align:center;margin:0}
        .error[hidden]{display:none}
        @media (max-height:740px){.entry{width:min(100%,410px)}:host{padding:16px}}
      </style>
      <section class="entry" aria-label="JAYO mystery box opening">
        <h1 class="title">Your first JAYO!</h1><p class="tagline">Open your free starter box before you battle.</p>
        <jayo-unboxing hide-controls></jayo-unboxing>
        <p class="name" hidden><span class="rarity">Legendary</span>Erling Haaland<span class="claim-note">Added to your demo collection</span></p>
        <button id="open" type="button" disabled>Loading box…</button>
        <p class="error" role="alert" hidden>Box art could not load. Reload the page to try again.</p>
        <button id="fight" type="button" hidden>Enter Fight</button>
      </section>`;
    this._stage = this.shadowRoot.querySelector('jayo-unboxing');
    this._open = this.shadowRoot.getElementById('open');
    this._fight = this.shadowRoot.getElementById('fight');
    this._name = this.shadowRoot.querySelector('.name');
    this._phase = 'mystery';
    this._stage.whenReady().then(()=>{this._open.disabled=false;this._open.textContent='Open Box';}).catch(()=>{this._open.hidden=true;this.shadowRoot.querySelector('.error').hidden=false;});
    this._open.addEventListener('click', () => this._begin());
    this._stage.addEventListener('jayo:revealed', () => this._readyToFight());
    this._fight.addEventListener('click', () => this._enterFight());
  }
  get phase() { return this._phase; }
  _begin() {
    if (this._phase !== 'mystery') return;
    this._phase = 'opening';
    this._open.disabled = true;
    this._open.textContent = 'Opening…';
    this._stage.open();
  }
  _readyToFight() {
    if (this._phase !== 'opening') return;
    this._phase = 'revealed';
    this._open.hidden = true;
    this._name.hidden = false;
    this.shadowRoot.querySelector('.title').textContent='Figure unlocked';
    this.shadowRoot.querySelector('.tagline').hidden=true;
    this._fight.hidden = false;
    this._fight.focus();
  }
  _enterFight() {
    if (this._phase !== 'revealed') return;
    this._phase = 'entered';
    this._fight.disabled = true;
    this.dispatchEvent(new CustomEvent('jayo:enter-fight', {
      bubbles: true, composed: true, detail: { athleteId: 'erling-haaland', demo: true }
    }));
  }
}

if (!customElements.get('jayo-battle-entry')) customElements.define('jayo-battle-entry', JayoBattleEntry);

/**
 * Mount entry in an existing single-page demo before the battle UI.
 * Call once, before the opponent/fighter selection or engine startup.
 * startFight receives the selected athlete ID only after the player clicks Enter Fight.
 */
export function mountJayoBattleEntry({battleRoot, container = battleRoot.parentElement, startFight, onReveal}) {
  if (!battleRoot || !container || container === battleRoot || battleRoot.contains(container)) {
    throw new Error('Mount the JAYO entry outside the battle root.');
  }
  if (typeof startFight !== 'function') throw new TypeError('Provide the existing fight-start callback.');
  const gate = document.createElement('jayo-battle-entry');
  battleRoot.hidden = true;
  battleRoot.inert = true;
  container.prepend(gate);
  gate.addEventListener('jayo:revealed',()=>onReveal?.('erling-haaland'),{once:true});
  gate.addEventListener('jayo:enter-fight', (event) => {
    const { athleteId } = event.detail;
    battleRoot.hidden = false;
    battleRoot.inert = false;
    startFight(athleteId);
    gate.remove();
    window.scrollTo(0,0);
  }, { once: true });
  return gate;
}
