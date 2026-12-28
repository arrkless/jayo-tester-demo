/**
 * JAYO! Haaland box reveal, using the approved 16-frame artwork.
 * Framework-independent. Mount <jayo-unboxing> or call element.open().
 * Event: jayo:revealed (bubbles, composed), after the final boxed-athlete frame.
 */
const FRAME_COUNT = 16;
const FRAME_DURATION = 160;
const FRAME_SIZE = 312;
const COLS = 4;
const ASSET = new URL('./jayo-haaland-reveal.png?v=front-face-1', import.meta.url).href;

class JayoUnboxing extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:'open'});
    this.shadowRoot.innerHTML = `
      <style>
      :host {display:block; width:min(100%, 520px); color:#fff; font:inherit}
      .stage {position:relative; aspect-ratio:1; background:black; overflow:hidden; border-radius:10px; }
      canvas {width:100%;height:100%;display:block}
      .control {display:flex;justify-content:center;margin-top:16px}
      button {font:inherit; font-weight:800; min-width:160px; min-height:46px; padding:11px 24px; background:#b7f334;
        border:0;border-radius:7px;color:#10140a;cursor:pointer}
      button:focus-visible {outline:2px solid #fff;outline-offset:4px}
      button:disabled {opacity:.60;cursor:wait}
      :host([hide-controls]) .control {display:none}
      .status {position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);}
      </style>
      <div class="stage"><canvas width="312" height="312" role="img" aria-label="Unopened JAYO collectible box"></canvas></div>
      <div class="control"><button type="button" disabled>Open box</button></div>
      <span class="status" role="status" aria-live="polite"></span>
    `;
    this._canvas = this.shadowRoot.querySelector('canvas');
    this._ctx = this._canvas.getContext('2d');
    this._button = this.shadowRoot.querySelector('button');
    this._status = this.shadowRoot.querySelector('.status');
    this._image = new Image();
    this._state = 'loading';
    this._raf = 0;
    this._generation = 0;
    this._button.addEventListener('click', () => this.open());
    this._load = new Promise((resolve, reject) => {
      this._image.onload = () => {
        if (this._image.naturalWidth !== FRAME_SIZE * COLS ||
            this._image.naturalHeight !== FRAME_SIZE * Math.ceil(FRAME_COUNT / COLS)) {
          this._state = 'error';
          this._status.textContent = 'Reveal artwork is unavailable.';
          reject(new Error('Unexpected JAYO spritesheet dimensions'));
          return;
        }
        if (this._state === 'loading') this.reset();
        resolve();
      };
      this._image.onerror = () => {
        this._state = 'error';
        this._status.textContent = 'Reveal artwork is unavailable.';
        reject(new Error('JAYO reveal artwork could not load'));
      };
      this._image.src = this.getAttribute('src') || ASSET;
    });
    this._load.catch(() => {});
  }
  disconnectedCallback() {
    cancelAnimationFrame(this._raf);
    ++this._generation;
    if (this._state === 'playing') this.reset();
  }
  get state() { return this._state; }
  whenReady() { return this._load; }
  _draw(i) {
    const x = (i % COLS) * FRAME_SIZE;
    const y = Math.floor(i / COLS) * FRAME_SIZE;
    this._ctx.clearRect(0,0,FRAME_SIZE,FRAME_SIZE);
    this._ctx.drawImage(this._image,x,y,FRAME_SIZE,FRAME_SIZE,0,0,FRAME_SIZE,FRAME_SIZE);
  }
  reset() {
    cancelAnimationFrame(this._raf);
    ++this._generation;
    if (!this._image.complete || !this._image.naturalWidth) return;
    this._draw(0);
    this._state = 'ready';
    this._button.disabled = false;
    this._button.textContent = 'Open box';
    this._canvas.setAttribute('aria-label','Unopened JAYO collectible box');
    this._status.textContent = '';
  }
  async open() {
    if (this._state === 'playing' || this._state === 'error') return;
    try { await this._load; } catch { return; }
    if (this._state === 'playing' || !this.isConnected) return;
    const generation = ++this._generation;
    this._state = 'playing';
    this._button.disabled = true;
    this._button.textContent = 'Opening…';
    this._status.textContent = 'Opening collectible box.';
    this._draw(0);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this._finish(generation);
      return;
    }
    let start;
    const step = (now) => {
      if (generation !== this._generation || !this.isConnected) return;
      start ??= now;
      const elapsed = now - start;
      this._draw(Math.min(FRAME_COUNT - 1, Math.floor(elapsed / FRAME_DURATION)));
      if (elapsed < FRAME_COUNT * FRAME_DURATION) this._raf = requestAnimationFrame(step);
      else this._finish(generation);
    };
    this._raf = requestAnimationFrame(step);
  }
  _finish(generation) {
    if (generation !== this._generation) return;
    this._draw(FRAME_COUNT - 1);
    this._state = 'revealed';
    this._button.disabled = false;
    this._button.textContent = 'Replay reveal';
    this._canvas.setAttribute('aria-label','Erling Haaland collectible figure inside the JAYO retail box');
    this._status.textContent = 'Erling Haaland revealed.';
    this.dispatchEvent(new CustomEvent('jayo:revealed', {
      bubbles:true, composed:true, detail:{ athlete:'Erling Haaland', athleteId:'erling-haaland', demo:true }
    }));
  }
}

if (!customElements.get('jayo-unboxing')) customElements.define('jayo-unboxing',JayoUnboxing);
