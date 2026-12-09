import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const EXPO_EASE = (t: number): number => Math.min(1, 1.001 - Math.pow(2, -10 * t));

export class SmoothScroll {
  public readonly lenis: Lenis;
  private rawVelocity = 0;
  private smoothedVelocity = 0;
  private prevScrollY = window.scrollY;
  private readonly startupGraceUntil = performance.now() + 500;
  private readonly cleanups: Array<() => void> = [];

  constructor() {
    const isCoarseOrNarrow =
      window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;

    this.lenis = new Lenis({
      lerp: 0.068,
      wheelMultiplier: 0.85,
      touchMultiplier: 1.35,
      smoothWheel: true,
      syncTouch: !isCoarseOrNarrow,
    });

    this.lenis.on('scroll', (e: { velocity: number }) => {
      if (performance.now() < this.startupGraceUntil) {
        this.rawVelocity = 0;
        this.prevScrollY = window.scrollY;
      } else {
        this.rawVelocity = e.velocity;
      }
      ScrollTrigger.update();
    });

    const onNativeScroll = (): void => {
      const curr = window.scrollY;
      const dy = curr - this.prevScrollY;
      this.prevScrollY = curr;
      if (performance.now() < this.startupGraceUntil) {
        this.rawVelocity = 0;
      } else if (Math.abs(dy) > 0.2) {
        this.rawVelocity = Math.max(-40, Math.min(40, dy * 0.45));
      }
      ScrollTrigger.update();
    };
    window.addEventListener('scroll', onNativeScroll, { passive: true });
    this.cleanups.push(() => window.removeEventListener('scroll', onNativeScroll));

    gsap.ticker.lagSmoothing(0);
    this.bindAnchorLinks();
    this.bindKeyboardNavigation();
    this.bindRecoveryListeners();
  }

  private bindRecoveryListeners(): void {
    const recover = (): void => {
      this.resume();
    };

    const onVisibility = (): void => {
      if (!document.hidden) recover();
    };

    window.addEventListener('focus', recover, { passive: true });
    window.addEventListener('pageshow', recover, { passive: true });
    document.addEventListener('visibilitychange', onVisibility, { passive: true });
    window.addEventListener('pointerdown', recover, { passive: true });
    window.addEventListener('wheel', recover, { passive: true });

    this.cleanups.push(() => {
      window.removeEventListener('focus', recover);
      window.removeEventListener('pageshow', recover);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointerdown', recover);
      window.removeEventListener('wheel', recover);
    });
  }

  public resume(): void {
    this.lenis.start();
    gsap.ticker.wake();
    ScrollTrigger.update();
  }

  private bindAnchorLinks(): void {
    const anchors = document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]');
    anchors.forEach((a) => {
      const onClick = (e: MouseEvent): void => {
        const href = a.getAttribute('href');
        if (!href || href.length < 2) return;
        e.preventDefault();
        this.resume();
        if (href === '#act-hero') {
          this.scrollTo(0);
          return;
        }
        const target = document.querySelector<HTMLElement>(href);
        if (!target) return;
        this.scrollTo(target);
      };
      a.addEventListener('click', onClick);
      this.cleanups.push(() => a.removeEventListener('click', onClick));
    });
  }

  private bindKeyboardNavigation(): void {
    const onKeyDown = (e: KeyboardEvent): void => {
      const active = document.activeElement;
      const isTyping =
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        (active instanceof HTMLElement && active.isContentEditable);
      if (isTyping) return;

      if (
        e.code === 'Space' &&
        (active instanceof HTMLButtonElement || active instanceof HTMLAnchorElement)
      ) {
        return;
      }

      const lightbox = document.getElementById('media-lightbox');
      if (lightbox && !lightbox.hidden) return;

      const step = window.innerHeight * 0.72;
      const currentY = window.scrollY;
      const maxY = Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);

      let targetY: number | null = null;
      switch (e.code) {
        case 'ArrowDown':
          targetY = Math.min(maxY, currentY + 180);
          break;
        case 'ArrowUp':
          targetY = Math.max(0, currentY - 180);
          break;
        case 'PageDown':
          targetY = Math.min(maxY, currentY + step);
          break;
        case 'PageUp':
          targetY = Math.max(0, currentY - step);
          break;
        case 'Space':
          targetY = e.shiftKey
            ? Math.max(0, currentY - step)
            : Math.min(maxY, currentY + step);
          break;
        case 'Home':
          targetY = 0;
          break;
        case 'End':
          targetY = maxY;
          break;
        default:
          return;
      }

      e.preventDefault();
      this.resume();
      this.scrollTo(targetY, 0.85);
    };

    window.addEventListener('keydown', onKeyDown);
    this.cleanups.push(() => window.removeEventListener('keydown', onKeyDown));
  }

  public tick(timeSeconds: number): void {
    this.lenis.raf(timeSeconds * 1000);
    this.smoothedVelocity += (this.rawVelocity - this.smoothedVelocity) * 0.14;
    this.rawVelocity *= 0.85;
  }

  public getProgress(): number {
    const maxScroll = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      1
    );
    return Math.max(0, Math.min(1, window.scrollY / maxScroll));
  }

  public getVelocity(): number {
    return this.smoothedVelocity;
  }

  public scrollTo(target: string | number | HTMLElement, duration = 1.35): void {
    this.lenis.start();
    this.lenis.scrollTo(target, {
      duration,
      easing: EXPO_EASE,
    });
  }

  public dispose(): void {
    this.cleanups.forEach((fn) => fn());
    this.lenis.destroy();
  }
}
