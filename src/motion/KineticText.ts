import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const GLYPH_POOL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/—+×·▪▫';

interface DecodeSlot {
  live: HTMLElement;
  targetChar: string;
}

interface DecodeInstance {
  slots: DecodeSlot[];
  renderProgress: (progress: number) => void;
}

export class KineticText {
  private readonly cleanups: Array<() => void> = [];
  private readonly triggers: ScrollTrigger[] = [];
  private readonly decodeInstances: DecodeInstance[] = [];
  private readonly headlineEls: HTMLElement[] = [];
  private readonly heroLines: HTMLElement[] = [];

  constructor() {
    this.initScrubDecode();
    this.initSnapDecode();
    this.initTumblers();
    this.initBlockWipes();
    this.initRuleSweeps();
  }

  private escapeChar(ch: string): string {
    if (ch === '&') return '&amp;';
    if (ch === '<') return '&lt;';
    if (ch === '>') return '&gt;';
    return ch;
  }

  private escapeText(text: string): string {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  private buildZeroJitterSlots(el: HTMLElement, text: string, preserveHeroLines = false): DecodeInstance {
    el.setAttribute('aria-label', text);

    const buildWordHtml = (word: string): string => {
      const charSpans = Array.from(word)
        .map((ch) => {
          const safe = this.escapeChar(ch);
          return `<span class="glyph-slot"><span class="glyph-ghost" aria-hidden="true">${safe}</span><span class="glyph-live" aria-hidden="true">${safe}</span></span>`;
        })
        .join('');
      return `<span class="word-wrap">${charSpans}</span>`;
    };

    if (preserveHeroLines) {
      const lineSpans = Array.from(el.querySelectorAll<HTMLElement>('.hero-line'));
      if (lineSpans.length > 0) {
        lineSpans.forEach((lineEl) => {
          const lineText = lineEl.textContent?.trim() ?? '';
          lineEl.innerHTML = lineText.split(/\s+/).map(buildWordHtml).join(' ');
          this.heroLines.push(lineEl);
        });
      } else {
        el.innerHTML = text.split(/\s+/).map(buildWordHtml).join(' ');
      }
    } else {
      el.innerHTML = text.split(/\s+/).map(buildWordHtml).join(' ');
    }

    const slotEls = Array.from(el.querySelectorAll<HTMLElement>('.glyph-slot'));
    const slots: DecodeSlot[] = slotEls.map((slot) => {
      const ghost = slot.querySelector<HTMLElement>('.glyph-ghost');
      const live = slot.querySelector<HTMLElement>('.glyph-live')!;
      return {
        live,
        targetChar: ghost?.textContent ?? '',
      };
    });

    const renderProgress = (progress: number): void => {
      const p = Math.max(0, Math.min(1, progress));
      const total = slots.length;
      if (total === 0) return;

      if (p >= 0.995) {
        slots.forEach((s) => {
          s.live.textContent = s.targetChar;
          s.live.classList.remove('is-resolving-lead');
        });
        return;
      }

      const resolvedFloat = p * total;
      const leadIdx = Math.floor(resolvedFloat);
      const stepBucket = Math.floor(p * 28);

      slots.forEach((s, idx) => {
        if (idx < leadIdx) {
          s.live.textContent = s.targetChar;
          s.live.classList.remove('is-resolving-lead');
        } else {
          const glyphIdx = (idx * 17 + stepBucket * 7) % GLYPH_POOL.length;
          s.live.textContent = GLYPH_POOL[glyphIdx] ?? s.targetChar;
          s.live.classList.toggle('is-resolving-lead', idx === leadIdx && p > 0.02);
        }
      });
    };

    const instance = { slots, renderProgress };
    this.decodeInstances.push(instance);
    return instance;
  }

  // A1. Zero-Jitter Scroll-Scrubbed Character Decode
  private initScrubDecode(): void {
    const els = document.querySelectorAll<HTMLElement>('[data-kinetic="scrub-decode"]');
    els.forEach((el) => {
      const text = el.textContent?.trim() ?? '';
      if (!text) return;

      const isHero = el.closest('#act-hero') !== null;
      const isHeadline = el.matches('h1, h2, h3');
      if (isHeadline) this.headlineEls.push(el);

      const instance = this.buildZeroJitterSlots(el, text, isHero && el.matches('h1'));

      if (isHero) {
        // Immediate optical decode settle on hero entry (zero scroll needed)
        const state = { p: 0 };
        instance.renderProgress(0);
        gsap.to(state, {
          p: 1,
          duration: 0.65,
          delay: 0.04,
          ease: 'power3.out',
          onUpdate: () => instance.renderProgress(state.p),
          onComplete: () => instance.renderProgress(1),
        });
        return;
      }

      const isContact = el.closest('#act-contact') !== null;
      instance.renderProgress(0);

      const st = ScrollTrigger.create({
        trigger: el,
        start: isContact ? 'top 95%' : 'top 92%',
        end: isContact ? 'top 76%' : 'top 48%',
        scrub: 0.4,
        onUpdate: (self) => instance.renderProgress(self.progress),
      });
      this.triggers.push(st);
    });
  }

  // A2. Velocity Snap-Decode (280ms fast resolve on entry + hover/tap)
  private initSnapDecode(): void {
    const els = document.querySelectorAll<HTMLElement>('[data-kinetic="snap-decode"]');
    els.forEach((el) => {
      const textTarget = el.querySelector<HTMLElement>('[data-decode-text]') ?? el;
      const text = textTarget.textContent?.trim() ?? '';
      if (!text) return;

      const instance = this.buildZeroJitterSlots(textTarget, text, false);

      const runSnap = (): void => {
        const state = { p: 0 };
        gsap.killTweensOf(state);
        gsap.to(state, {
          p: 1,
          duration: 0.28,
          ease: 'power3.out',
          onUpdate: () => instance.renderProgress(state.p),
          onComplete: () => instance.renderProgress(1),
        });
      };

      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top 93%',
        once: true,
        onEnter: runSnap,
      });
      this.triggers.push(st);

      const onEnter = (e: PointerEvent): void => {
        if (e.pointerType === 'mouse') runSnap();
      };
      el.addEventListener('pointerenter', onEnter, { passive: true });
      this.cleanups.push(() => el.removeEventListener('pointerenter', onEnter));
    });
  }

  // B. Mechanical Split-Flap / Vertical Tumbler Roll
  private initTumblers(): void {
    const els = document.querySelectorAll<HTMLElement>('[data-kinetic="tumbler"]');
    els.forEach((el) => {
      const text = el.textContent?.trim() ?? '';
      if (!text) return;
      el.setAttribute('aria-label', text);

      const tokens = text.split(/\s+/);
      el.innerHTML = tokens
        .map((token) => {
          const safe = this.escapeText(token);
          return `<span class="tumbler-window"><span class="tumbler-track" aria-hidden="true"><span class="tumbler-cell">${safe}</span><span class="tumbler-cell">${safe}</span><span class="tumbler-cell">${safe}</span></span></span>`;
        })
        .join(' ');

      const tracks = el.querySelectorAll<HTMLElement>('.tumbler-track');
      gsap.set(tracks, { yPercent: -66.666 });

      const isHero = el.closest('#act-hero') !== null;
      if (isHero) {
        gsap.to(tracks, {
          yPercent: 0,
          duration: 0.62,
          stagger: 0.04,
          ease: 'expo.out',
          delay: 0.08,
        });
        return;
      }

      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top 93%',
        once: true,
        onEnter: () => {
          gsap.to(tracks, {
            yPercent: 0,
            duration: 0.56,
            stagger: 0.032,
            ease: 'expo.out',
          });
        },
      });
      this.triggers.push(st);
    });
  }

  // C. Kinetic Redaction-Block Slice Reveal
  private initBlockWipes(): void {
    const els = document.querySelectorAll<HTMLElement>('[data-kinetic="block-wipe"]');
    els.forEach((el) => {
      const content = el.innerHTML;
      el.classList.add('block-wipe-host');
      el.innerHTML = `<span class="block-wipe-inner">${content}</span>`;

      const inner = el.querySelector<HTMLElement>('.block-wipe-inner');
      if (!inner) return;

      const isContact = el.closest('#act-contact') !== null;
      const isLight = el.closest('#act-finale') !== null;
      gsap.set(inner, { opacity: 0.08 });

      const st = ScrollTrigger.create({
        trigger: el,
        start: isContact ? 'top 95%' : 'top 90%',
        once: true,
        onEnter: () => {
          const existing = el.querySelector('.kinetic-shutter-bar');
          if (existing) existing.remove();

          const bar = document.createElement('span');
          bar.className = `kinetic-shutter-bar ${
            isLight ? 'kinetic-shutter-bar--light' : 'kinetic-shutter-bar--dark'
          }`;
          bar.setAttribute('aria-hidden', 'true');
          el.appendChild(bar);

          gsap
            .timeline({ onComplete: () => bar.remove() })
            .fromTo(
              bar,
              { scaleX: 0, transformOrigin: 'left center' },
              {
                scaleX: 1,
                duration: 0.14,
                ease: 'power4.in',
                onComplete: () => {
                  gsap.set(inner, { opacity: 1 });
                },
              }
            )
            .to(bar, {
              scaleX: 0,
              transformOrigin: 'right center',
              duration: 0.16,
              ease: 'power4.out',
            });
        },
      });
      this.triggers.push(st);
    });
  }

  private initRuleSweeps(): void {
    const rows = document.querySelectorAll<HTMLElement>('.rule-sweep-row');
    rows.forEach((row) => {
      const rule = row.querySelector<HTMLElement>('.rule-sweep-line');
      const inner = row.querySelector<HTMLElement>('.rule-sweep-inner');
      const isContact = row.closest('#act-contact') !== null;

      if (rule) gsap.set(rule, { scaleX: 0, transformOrigin: 'left center' });
      if (inner) gsap.set(inner, { clipPath: 'inset(0% 100% 0% 0%)', opacity: 0.2 });

      const st = ScrollTrigger.create({
        trigger: row,
        start: isContact ? 'top 97%' : 'top 92%',
        once: true,
        onEnter: () => {
          if (rule) {
            gsap.to(rule, { scaleX: 1, duration: 0.42, ease: 'power3.out' });
          }
          if (inner) {
            gsap.to(inner, {
              clipPath: 'inset(0% 0% 0% 0%)',
              opacity: 1,
              duration: 0.48,
              delay: 0.05,
              ease: 'power3.out',
            });
          }
        },
      });
      this.triggers.push(st);
    });
  }

  public forceRevealFooterContact(): void {
    const contact = document.getElementById('act-contact');
    if (!contact) return;

    contact.querySelectorAll<HTMLElement>('.glyph-slot').forEach((slot) => {
      const ghost = slot.querySelector<HTMLElement>('.glyph-ghost');
      const live = slot.querySelector<HTMLElement>('.glyph-live');
      if (live && ghost) {
        live.textContent = ghost.textContent;
        live.classList.remove('is-resolving-lead');
      }
    });

    contact.querySelectorAll<HTMLElement>('.block-wipe-inner').forEach((inner) => {
      gsap.set(inner, { opacity: 1 });
    });

    contact.querySelectorAll<HTMLElement>('.tumbler-track').forEach((track) => {
      gsap.set(track, { yPercent: 0 });
    });

    contact.querySelectorAll<HTMLElement>('.rule-sweep-line').forEach((rule) => {
      gsap.to(rule, { scaleX: 1, duration: 0.25, ease: 'power2.out' });
    });

    contact.querySelectorAll<HTMLElement>('.rule-sweep-inner').forEach((inner) => {
      gsap.set(inner, { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 });
    });

    const emailBlock = document.getElementById('email-action-block');
    if (emailBlock) {
      gsap.set(emailBlock, { opacity: 1, y: 0, visibility: 'visible' });
    }
  }

  // D. Scroll-Velocity Kinetic Split & Micro-Shear (clamped ±6px / ±1.5deg)
  public updateVelocity(velocity: number): void {
    const shearDeg = Math.max(-1.5, Math.min(1.5, velocity * 0.038));
    const xDrift = Math.max(-6, Math.min(6, velocity * 0.14));

    this.headlineEls.forEach((el) => {
      if (el.closest('#act-hero')) return;
      el.style.transform = `skewY(${shearDeg.toFixed(3)}deg)`;
    });

    this.heroLines.forEach((line, idx) => {
      const dir = idx % 2 === 0 ? 1 : -1;
      line.style.transform = `translate3d(${(xDrift * dir).toFixed(2)}px, 0, 0) skewY(${shearDeg.toFixed(3)}deg)`;
    });
  }

  public dispose(): void {
    this.cleanups.forEach((fn) => fn());
    this.triggers.forEach((st) => st.kill());
  }
}
