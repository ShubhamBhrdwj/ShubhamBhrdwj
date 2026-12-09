import gsap from 'gsap';

export class TelemetryHUD {
  private readonly scrollPctEl: HTMLElement | null;
  private readonly progressBarEl: HTMLElement | null;
  private readonly copyBtn: HTMLButtonElement | null;
  private readonly copyLabel: HTMLElement | null;
  private readonly onResumeLoop?: () => void;

  private copyResetTimeoutId = 0;
  private mailFrameTimeoutId = 0;
  private readonly onCopyClickBound: (e: MouseEvent) => void;
  private readonly onMailClickBound: (e: MouseEvent) => void;

  constructor(onResumeLoop?: () => void) {
    this.onResumeLoop = onResumeLoop;
    this.scrollPctEl = document.getElementById('hud-scroll-pct');
    this.progressBarEl = document.getElementById('hud-progress-bar');
    this.copyBtn = document.getElementById('copy-email-btn') as HTMLButtonElement | null;
    this.copyLabel = document.getElementById('copy-email-label');

    this.onCopyClickBound = this.handleCopyEmail.bind(this);
    this.onMailClickBound = this.handleMailtoClick.bind(this);

    this.copyBtn?.addEventListener('click', this.onCopyClickBound);
    document.addEventListener('click', this.onMailClickBound);
  }

  public updateScrollProgress(progress: number): void {
    const clamped = Math.max(0, Math.min(1, progress));
    if (this.scrollPctEl) {
      const pct = Math.round(clamped * 100);
      this.scrollPctEl.textContent = `${String(pct).padStart(2, '0')}%`;
    }
    if (this.progressBarEl) {
      this.progressBarEl.style.transform = `scaleX(${clamped.toFixed(4)})`;
    }
  }

  private flashButtonShutter(btn: HTMLElement): void {
    const existing = btn.querySelector('.kinetic-shutter-bar');
    if (existing) existing.remove();

    const bar = document.createElement('span');
    bar.className = 'kinetic-shutter-bar kinetic-shutter-bar--light';
    bar.setAttribute('aria-hidden', 'true');
    btn.appendChild(bar);

    gsap
      .timeline({ onComplete: () => bar.remove() })
      .fromTo(
        bar,
        { scaleX: 0, transformOrigin: 'left center' },
        { scaleX: 1, duration: 0.12, ease: 'power4.in' }
      )
      .to(bar, {
        scaleX: 0,
        transformOrigin: 'right center',
        duration: 0.13,
        ease: 'power4.out',
      });
  }

  private async handleCopyEmail(e: MouseEvent): Promise<void> {
    e.preventDefault();
    if (!this.copyBtn || !this.copyLabel) return;
    const email = this.copyBtn.dataset.email ?? '';
    if (!email) return;

    const scrollBefore = window.scrollY;
    this.flashButtonShutter(this.copyBtn);

    let copied = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(email);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied) {
      const textarea = document.createElement('textarea');
      textarea.value = email;
      textarea.setAttribute('readonly', 'true');
      textarea.style.position = 'fixed';
      textarea.style.top = '0';
      textarea.style.left = '0';
      textarea.style.width = '1px';
      textarea.style.height = '1px';
      textarea.style.opacity = '0';
      textarea.style.pointerEvents = 'none';
      document.body.appendChild(textarea);
      textarea.focus({ preventScroll: true });
      textarea.select();
      try {
        document.execCommand('copy');
      } catch {
        // Ignore legacy clipboard failures silently
      }
      document.body.removeChild(textarea);
      if (Math.abs(window.scrollY - scrollBefore) > 2) {
        window.scrollTo(0, scrollBefore);
      }
    }

    this.copyBtn.classList.add('is-copied');
    this.copyLabel.textContent = 'COPIED ✓';
    this.onResumeLoop?.();

    if (this.copyResetTimeoutId) {
      window.clearTimeout(this.copyResetTimeoutId);
    }
    this.copyResetTimeoutId = window.setTimeout(() => {
      this.copyBtn?.classList.remove('is-copied');
      if (this.copyLabel) {
        this.copyLabel.textContent = 'COPY EMAIL';
      }
    }, 2200);
  }

  private handleMailtoClick(e: MouseEvent): void {
    if (!(e.target instanceof Element)) return;
    const anchor = e.target.closest<HTMLAnchorElement>('a[href^="mailto:"]');
    if (!anchor) return;

    const href = anchor.getAttribute('href');
    if (!href) return;

    // Launch OS mail protocol without triggering page-level beforeunload teardown
    e.preventDefault();
    this.onResumeLoop?.();

    const frame = document.createElement('iframe');
    frame.style.display = 'none';
    frame.style.position = 'fixed';
    frame.style.width = '0';
    frame.style.height = '0';
    frame.setAttribute('aria-hidden', 'true');
    frame.src = href;
    document.body.appendChild(frame);

    window.clearTimeout(this.mailFrameTimeoutId);
    this.mailFrameTimeoutId = window.setTimeout(() => {
      frame.remove();
      this.onResumeLoop?.();
    }, 800);
  }

  public dispose(): void {
    window.clearTimeout(this.copyResetTimeoutId);
    window.clearTimeout(this.mailFrameTimeoutId);
    this.copyBtn?.removeEventListener('click', this.onCopyClickBound);
    document.removeEventListener('click', this.onMailClickBound);
  }
}
