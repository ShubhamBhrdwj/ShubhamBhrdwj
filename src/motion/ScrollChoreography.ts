import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { additionalWork } from '../data/portfolio';
import { renderAdditionalProjectHtml } from '../ui/RenderSections';
import type { FluidStage } from '../webgl/FluidStage';
import { KineticText } from './KineticText';

gsap.registerPlugin(ScrollTrigger);

export class ScrollChoreography {
  private readonly fluidStage: FluidStage;
  private readonly kineticText: KineticText;
  private readonly cleanups: Array<() => void> = [];
  private readonly triggers: ScrollTrigger[] = [];
  private readonly mm = gsap.matchMedia();
  private robothonParallaxTrigger: ScrollTrigger | null = null;

  private zoomPulse = 0;
  private activeProjectIndex = 0;
  private footerForced = false;
  private readonly startupGraceUntil = performance.now() + 500;
  private lastSectionTriggerAt = 0;

  constructor(fluidStage: FluidStage) {
    this.fluidStage = fluidStage;
    this.kineticText = new KineticText();

    this.setupFluidColorGrading();
    this.setupSectionPulsesAndFocus();
    this.setupApertureTransitions();
    this.setupSpatialConnectors();
    this.setupSliceLockInteractions();
    this.setupRobothonParallax();
    this.setupHeaderAndMobileMenu();
    this.setupNavShutterLinks();
    this.setupDigiiReelControls();
    this.setupAdditionalWorkSelector();
    this.setupLightbox();
    this.setupOpticalCursor();
  }

  private triggerShutterWipe(
    host: HTMLElement,
    tone: 'dark' | 'light',
    onCovered?: () => void
  ): void {
    const existing = host.querySelector('.kinetic-shutter-bar');
    if (existing) existing.remove();

    const bar = document.createElement('span');
    bar.className = `kinetic-shutter-bar ${
      tone === 'light' ? 'kinetic-shutter-bar--light' : 'kinetic-shutter-bar--dark'
    }`;
    bar.setAttribute('aria-hidden', 'true');
    host.appendChild(bar);

    const tl = gsap.timeline({
      onComplete: () => bar.remove(),
    });
    tl.fromTo(
      bar,
      { scaleX: 0, transformOrigin: 'left center' },
      {
        scaleX: 1,
        duration: 0.13,
        ease: 'power4.inOut',
        onComplete: () => onCovered?.(),
      }
    ).to(bar, {
      scaleX: 0,
      transformOrigin: 'right center',
      duration: 0.13,
      ease: 'power4.inOut',
    });
  }

  private triggerSliceLock(target: HTMLElement): void {
    gsap.killTweensOf(target, 'x');
    gsap
      .timeline()
      .set(target, { x: -6 })
      .to(target, { x: 6, duration: 0.04, ease: 'steps(1)' })
      .to(target, { x: -3, duration: 0.04, ease: 'steps(1)' })
      .to(target, { x: 0, duration: 0.04, ease: 'steps(1)' });
  }

  private setupFluidColorGrading(): void {
    const tlDigii = gsap.timeline({
      scrollTrigger: {
        trigger: '#act-digii',
        start: 'top 95%',
        end: 'top 30%',
        scrub: 0.5,
      },
    });
    tlDigii.to(this.fluidStage.themeState, {
      bgR: 4 / 255,
      bgG: 12 / 255,
      bgB: 9 / 255,
      accR: 16 / 255,
      accG: 185 / 255,
      accB: 129 / 255,
      ease: 'none',
    });
    if (tlDigii.scrollTrigger) this.triggers.push(tlDigii.scrollTrigger);

    const initialTint = additionalWork[0]?.accentTint ?? {
      bgRgb: [12, 6, 4] as [number, number, number],
      accentRgb: [234, 88, 12] as [number, number, number],
    };

    const tlAdditional = gsap.timeline({
      scrollTrigger: {
        trigger: '#additional-work',
        start: 'top 90%',
        end: 'top 25%',
        scrub: 0.5,
      },
    });
    tlAdditional.to(this.fluidStage.themeState, {
      bgR: initialTint.bgRgb[0] / 255,
      bgG: initialTint.bgRgb[1] / 255,
      bgB: initialTint.bgRgb[2] / 255,
      accR: initialTint.accentRgb[0] / 255,
      accG: initialTint.accentRgb[1] / 255,
      accB: initialTint.accentRgb[2] / 255,
      ease: 'none',
    });
    if (tlAdditional.scrollTrigger) this.triggers.push(tlAdditional.scrollTrigger);
  }

  private setupSectionPulsesAndFocus(): void {
    const actIds = ['#act-hero', '#act-digii', '#additional-work', '#act-stack', '#act-contact'];
    actIds.forEach((sel) => {
      const el = document.querySelector<HTMLElement>(sel);
      if (!el) return;
      const st = ScrollTrigger.create({
        trigger: el,
        start: sel === '#act-contact' ? 'top 92%' : 'top 68%',
        end: 'bottom 35%',
        onEnter: () => {
          if (sel === '#act-contact') {
            this.kineticText.forceRevealFooterContact();
          }
          const now = performance.now();
          if (now < this.startupGraceUntil || now - this.lastSectionTriggerAt < 450) return;
          this.lastSectionTriggerAt = now;
          this.fluidStage.triggerSectionPulse();
          if (sel !== '#act-hero') {
            const title = el.querySelector<HTMLElement>('.kinetic-title');
            if (title) this.triggerSliceLock(title);
          }
        },
        onEnterBack: () => {
          const now = performance.now();
          if (now < this.startupGraceUntil || now - this.lastSectionTriggerAt < 450) return;
          this.lastSectionTriggerAt = now;
          this.fluidStage.triggerSectionPulse();
        },
      });
      this.triggers.push(st);
    });

    const focusEls = document.querySelectorAll<HTMLElement>(
      '.digii-screen-frame, .robothon-frame-btn, .stack-ledger-row, .alabaster-contact-row'
    );
    focusEls.forEach((el) => {
      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top 66%',
        end: 'bottom 34%',
        toggleClass: { targets: el, className: 'is-scroll-focused' },
      });
      this.triggers.push(st);
    });
  }

  private setupApertureTransitions(): void {
    const hero = document.getElementById('act-hero');
    const heroInner = document.querySelector<HTMLElement>('.hero-inner');
    if (hero && heroInner) {
      const heroTl = gsap.timeline({
        scrollTrigger: {
          trigger: hero,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.35,
          onUpdate: (self) => {
            this.zoomPulse = Math.sin(self.progress * Math.PI) * 0.65;
          },
        },
      });
      heroTl.to(heroInner, {
        y: -36,
        scale: 1.05,
        opacity: 0.14,
        ease: 'power1.in',
      });
      if (heroTl.scrollTrigger) this.triggers.push(heroTl.scrollTrigger);
    }

    const apertureTargets = ['#act-digii .aperture-frame', '#additional-work .aperture-frame'];
    apertureTargets.forEach((sel) => {
      const el = document.querySelector<HTMLElement>(sel);
      if (!el) return;

      gsap.set(el, {
        clipPath: 'inset(4% 2.5% 4% 2.5%)',
        scale: 0.98,
        y: 28,
      });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: 'top 98%',
          end: 'top 52%',
          scrub: 0.45,
          onUpdate: (self) => {
            if (self.progress > 0.05 && self.progress < 0.95) {
              this.zoomPulse = Math.max(
                this.zoomPulse,
                Math.sin(self.progress * Math.PI) * 0.48
              );
            }
          },
        },
      });
      tl.to(el, {
        clipPath: 'inset(0% 0% 0% 0%)',
        scale: 1,
        y: 0,
        ease: 'power2.out',
      });
      if (tl.scrollTrigger) this.triggers.push(tl.scrollTrigger);
    });
  }

  private setupSpatialConnectors(): void {
    const connectors = document.querySelectorAll<SVGSVGElement>('.spatial-connector-svg');
    connectors.forEach((svg) => {
      const path = svg.querySelector<SVGPathElement>('.spatial-connector-path');
      const tick = svg.querySelector<SVGRectElement>('.spatial-connector-tick');
      if (!path) return;

      const len = path.getTotalLength();
      gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
      if (tick) gsap.set(tick, { scale: 0, transformOrigin: 'center center' });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: svg,
          start: 'top 90%',
          end: 'top 55%',
          scrub: 0.35,
        },
      });
      tl.to(path, { strokeDashoffset: 0, ease: 'none' });
      if (tick) tl.to(tick, { scale: 1, duration: 0.2, ease: 'power2.out' }, 0.8);
      if (tl.scrollTrigger) this.triggers.push(tl.scrollTrigger);
    });
  }

  private setupSliceLockInteractions(): void {
    const onEnter = (e: PointerEvent): void => {
      if (!(e.target instanceof Element) || e.pointerType !== 'mouse') return;
      const btn = e.target.closest<HTMLElement>('.slice-hover-target');
      if (!btn) return;
      this.triggerSliceLock(btn);
    };
    document.addEventListener('pointerenter', onEnter, true);
    this.cleanups.push(() => document.removeEventListener('pointerenter', onEnter, true));
  }

  private setupNavShutterLinks(): void {
    const navAnchors = document.querySelectorAll<HTMLAnchorElement>(
      '.hud-nav-link, .mobile-menu-link, .hero-ledger-row, .hero-actions a'
    );
    navAnchors.forEach((a) => {
      const onClick = (): void => {
        const href = a.getAttribute('href');
        if (!href || !href.startsWith('#')) return;
        const target = document.querySelector<HTMLElement>(href);
        const host = target?.querySelector<HTMLElement>('.shutter-host') ?? target;
        if (host) {
          const isLight = target?.closest('#act-finale') !== null;
          window.setTimeout(() => {
            this.triggerShutterWipe(host, isLight ? 'light' : 'dark');
          }, 220);
        }
      };
      a.addEventListener('click', onClick);
      this.cleanups.push(() => a.removeEventListener('click', onClick));
    });
  }

  private setupRobothonParallax(): void {
    this.mm.add('(min-width: 768px)', () => {
      this.bindRobothonParallaxTween();
    });
  }

  private bindRobothonParallaxTween(): void {
    if (this.robothonParallaxTrigger) {
      this.robothonParallaxTrigger.kill();
      this.robothonParallaxTrigger = null;
    }
    if (window.innerWidth < 768) return;

    const mobileFrame = document.querySelector<HTMLElement>('.robothon-mobile-col');
    if (!mobileFrame) return;

    const tween = gsap.fromTo(
      mobileFrame,
      { y: 18 },
      {
        y: -18,
        ease: 'none',
        scrollTrigger: {
          trigger: '#additional-work',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        },
      }
    );
    this.robothonParallaxTrigger = tween.scrollTrigger ?? null;
  }

  private setupHeaderAndMobileMenu(): void {
    const header = document.querySelector<HTMLElement>('.hud-top');
    const finale = document.getElementById('act-finale');
    if (header && finale) {
      const stLight = ScrollTrigger.create({
        trigger: finale,
        start: 'top 60px',
        end: 'bottom top',
        onEnter: () => header.classList.add('is-light'),
        onLeaveBack: () => header.classList.remove('is-light'),
      });
      this.triggers.push(stLight);
    }

    const navLinks = document.querySelectorAll<HTMLAnchorElement>('.hud-nav-link');
    const map = [
      { sel: '#act-digii', href: '#act-digii' },
      { sel: '#additional-work', href: '#additional-work' },
      { sel: '#act-stack', href: '#act-stack' },
      { sel: '#act-contact', href: '#act-contact' },
    ];
    map.forEach(({ sel, href }) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const st = ScrollTrigger.create({
        trigger: el,
        start: 'top center',
        end: 'bottom center',
        onToggle: (self) => {
          if (!self.isActive) return;
          navLinks.forEach((a) => {
            a.classList.toggle('is-active', a.getAttribute('href') === href);
          });
        },
      });
      this.triggers.push(st);
    });

    const heroEl = document.querySelector('#act-hero');
    if (heroEl) {
      const stHero = ScrollTrigger.create({
        trigger: heroEl,
        start: 'top top',
        end: 'bottom center',
        onToggle: (self) => {
          if (self.isActive) {
            navLinks.forEach((a) => a.classList.remove('is-active'));
          }
        },
      });
      this.triggers.push(stHero);
    }

    const toggleBtn = document.getElementById('mobile-menu-toggle');
    const closeBtn = document.getElementById('mobile-menu-close');
    const menu = document.getElementById('mobile-menu');
    const menuLinks = document.querySelectorAll<HTMLAnchorElement>('.mobile-menu-link');

    if (toggleBtn && closeBtn && menu) {
      const openMenu = (): void => {
        menu.hidden = false;
        toggleBtn.setAttribute('aria-expanded', 'true');
        closeBtn.focus();
      };
      const closeMenu = (): void => {
        menu.hidden = true;
        toggleBtn.setAttribute('aria-expanded', 'false');
      };

      toggleBtn.addEventListener('click', openMenu);
      closeBtn.addEventListener('click', closeMenu);
      menuLinks.forEach((link) => link.addEventListener('click', closeMenu));
      const onEsc = (e: KeyboardEvent): void => {
        if (e.key === 'Escape' && !menu.hidden) closeMenu();
      };
      window.addEventListener('keydown', onEsc);

      this.cleanups.push(() => {
        toggleBtn.removeEventListener('click', openMenu);
        closeBtn.removeEventListener('click', closeMenu);
        menuLinks.forEach((link) => link.removeEventListener('click', closeMenu));
        window.removeEventListener('keydown', onEsc);
      });
    }
  }

  private setupDigiiReelControls(): void {
    const reel = document.getElementById('digii-reel');
    const countEl = document.getElementById('digii-reel-count');
    if (!reel) return;

    const items = Array.from(reel.querySelectorAll<HTMLElement>('.digii-reel-item'));
    const total = items.length;

    const updateIndicator = (): void => {
      if (!countEl || total === 0) return;
      const firstItem = items[0];
      const itemSpan = firstItem ? firstItem.offsetWidth + 24 : 280;
      const idx = Math.max(0, Math.min(total - 1, Math.round(reel.scrollLeft / Math.max(itemSpan, 1))));
      countEl.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    };

    reel.addEventListener('scroll', updateIndicator, { passive: true });
    this.cleanups.push(() => reel.removeEventListener('scroll', updateIndicator));

    let isDown = false;
    let startX = 0;
    let scrollStart = 0;
    let dragged = false;

    const onDown = (e: MouseEvent): void => {
      isDown = true;
      dragged = false;
      startX = e.pageX;
      scrollStart = reel.scrollLeft;
      reel.classList.add('is-dragging');
    };

    const onMove = (e: MouseEvent): void => {
      if (!isDown) return;
      const dx = e.pageX - startX;
      if (Math.abs(dx) > 6) dragged = true;
      reel.scrollLeft = scrollStart - dx * 1.1;
    };

    const onUp = (): void => {
      if (!isDown) return;
      isDown = false;
      reel.classList.remove('is-dragging');
      if (dragged) {
        reel.dataset.justDragged = '1';
        window.setTimeout(() => {
          delete reel.dataset.justDragged;
        }, 90);
      }
    };

    reel.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mouseup', onUp);
    this.cleanups.push(() => {
      reel.removeEventListener('mousedown', onDown);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    });

    const navBtns = document.querySelectorAll<HTMLButtonElement>('[data-reel-dir]');
    navBtns.forEach((btn) => {
      const onClick = (): void => {
        const dir = Number(btn.dataset.reelDir ?? '1');
        const firstItem = items[0];
        const step = firstItem ? firstItem.offsetWidth + 24 : 320;
        reel.scrollBy({ left: dir * step, behavior: 'smooth' });
      };
      btn.addEventListener('click', onClick);
      this.cleanups.push(() => btn.removeEventListener('click', onClick));
    });
  }

  private setupAdditionalWorkSelector(): void {
    const tablist = document.querySelector<HTMLElement>('.project-selector-tabs');
    const panel = document.getElementById('additional-work-panel');
    const countEl = document.getElementById('additional-work-count');
    if (!tablist || !panel) return;

    const tabs = Array.from(tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]'));

    const activateProject = (nextIndex: number, focusTab = false): void => {
      if (additionalWork.length === 0) return;
      const bounded = (nextIndex + additionalWork.length) % additionalWork.length;
      const project = additionalWork[bounded];
      if (!project) return;

      tabs.forEach((tab, idx) => {
        const selected = idx === bounded;
        tab.classList.toggle('is-active', selected);
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        tab.setAttribute('tabindex', selected ? '0' : '-1');
        if (selected && focusTab) tab.focus();
      });

      if (countEl) {
        countEl.textContent = `${String(bounded + 1).padStart(2, '0')} / ${String(additionalWork.length).padStart(2, '0')}`;
      }

      if (bounded === this.activeProjectIndex) return;
      this.activeProjectIndex = bounded;

      this.fluidStage.triggerSectionPulse();
      gsap.to(this.fluidStage.themeState, {
        bgR: project.accentTint.bgRgb[0] / 255,
        bgG: project.accentTint.bgRgb[1] / 255,
        bgB: project.accentTint.bgRgb[2] / 255,
        accR: project.accentTint.accentRgb[0] / 255,
        accG: project.accentTint.accentRgb[1] / 255,
        accB: project.accentTint.accentRgb[2] / 255,
        duration: 0.55,
        ease: 'power2.out',
      });

      this.triggerShutterWipe(panel, 'dark', () => {
        panel.setAttribute('aria-labelledby', `tab-${project.id}`);
        panel.innerHTML = renderAdditionalProjectHtml(project);
        this.bindRobothonParallaxTween();
        ScrollTrigger.refresh();
      });
    };

    tabs.forEach((tab, idx) => {
      const onClick = (): void => activateProject(idx, false);
      tab.addEventListener('click', onClick);
      this.cleanups.push(() => tab.removeEventListener('click', onClick));
    });

    const onTabKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        activateProject(this.activeProjectIndex + 1, true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        activateProject(this.activeProjectIndex - 1, true);
      } else if (e.key === 'Home') {
        e.preventDefault();
        activateProject(0, true);
      } else if (e.key === 'End') {
        e.preventDefault();
        activateProject(additionalWork.length - 1, true);
      }
    };
    tablist.addEventListener('keydown', onTabKeyDown);
    this.cleanups.push(() => tablist.removeEventListener('keydown', onTabKeyDown));

    // Watch Dogs 2–inspired solid-block shutter wipe for Splash <-> Portal desktop switch
    const onViewClick = (e: MouseEvent): void => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest<HTMLButtonElement>('[data-project-view-src]');
      if (!btn || !panel.contains(btn)) return;

      const nextSrc = btn.dataset.projectViewSrc;
      const nextCaption = btn.dataset.projectViewCaption ?? '';
      const nextAlt = btn.dataset.projectViewAlt ?? '';
      const desktopImg = document.getElementById('additional-desktop-img') as HTMLImageElement | null;
      const desktopTrigger = document.getElementById('additional-desktop-trigger');
      const stageHost = document.getElementById('additional-stage-host');
      if (!nextSrc || !desktopImg || !desktopTrigger || desktopImg.getAttribute('src') === nextSrc) {
        return;
      }

      const groupBtns = panel.querySelectorAll<HTMLButtonElement>('[data-project-view-src]');
      groupBtns.forEach((b) => b.classList.toggle('is-active', b === btn));

      if (stageHost) {
        this.triggerShutterWipe(stageHost, 'dark', () => {
          desktopTrigger.dataset.lightboxSrc = nextSrc;
          desktopTrigger.dataset.lightboxCaption = nextCaption;
          desktopImg.src = nextSrc;
          desktopImg.alt = nextAlt;
        });
      } else {
        desktopTrigger.dataset.lightboxSrc = nextSrc;
        desktopTrigger.dataset.lightboxCaption = nextCaption;
        desktopImg.src = nextSrc;
        desktopImg.alt = nextAlt;
      }
    };

    panel.addEventListener('click', onViewClick);
    this.cleanups.push(() => panel.removeEventListener('click', onViewClick));
  }

  private setupLightbox(): void {
    const lightbox = document.getElementById('media-lightbox');
    const lightboxStage = document.getElementById('lightbox-stage');
    const lightboxImg = document.getElementById('lightbox-img') as HTMLImageElement | null;
    const lightboxCaption = document.getElementById('lightbox-caption');
    const lightboxCounter = document.getElementById('lightbox-counter');
    const closeBtn = document.getElementById('lightbox-close');
    const prevBtn = document.getElementById('lightbox-prev');
    const nextBtn = document.getElementById('lightbox-next');
    const reel = document.getElementById('digii-reel');

    if (!lightbox || !lightboxImg || !closeBtn) return;

    let activeTriggers: HTMLElement[] = [];
    let activeIdx = 0;

    const showIndex = (idx: number): void => {
      if (activeTriggers.length === 0) return;
      activeIdx = (idx + activeTriggers.length) % activeTriggers.length;
      const el = activeTriggers[activeIdx];
      if (!el) return;
      const src = el.dataset.lightboxSrc ?? '';
      const caption = el.dataset.lightboxCaption ?? '';
      lightboxImg.src = src;
      lightboxImg.alt = caption;
      if (lightboxCaption) lightboxCaption.textContent = caption;
      if (lightboxCounter) {
        lightboxCounter.textContent = `${String(activeIdx + 1).padStart(2, '0')} / ${String(activeTriggers.length).padStart(2, '0')}`;
      }
    };

    const close = (): void => {
      lightbox.hidden = true;
      lightboxImg.removeAttribute('src');
    };

    const onDocTriggerClick = (e: MouseEvent): void => {
      const target = e.target as HTMLElement | null;
      const triggerEl = target?.closest<HTMLElement>('[data-lightbox-src]');
      if (!triggerEl) return;
      if (reel?.dataset.justDragged === '1' && reel.contains(triggerEl)) return;

      activeTriggers = Array.from(document.querySelectorAll<HTMLElement>('[data-lightbox-src]'));
      const idx = Math.max(0, activeTriggers.indexOf(triggerEl));
      showIndex(idx);
      lightbox.hidden = false;
      closeBtn.focus();
    };

    document.addEventListener('click', onDocTriggerClick);
    this.cleanups.push(() => document.removeEventListener('click', onDocTriggerClick));

    const onPrev = (): void => showIndex(activeIdx - 1);
    const onNext = (): void => showIndex(activeIdx + 1);

    prevBtn?.addEventListener('click', onPrev);
    nextBtn?.addEventListener('click', onNext);
    closeBtn.addEventListener('click', close);

    const onBackdrop = (e: MouseEvent): void => {
      if (e.target === lightbox || e.target === lightboxStage) close();
    };
    const onKeyDown = (e: KeyboardEvent): void => {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') showIndex(activeIdx - 1);
      else if (e.key === 'ArrowRight') showIndex(activeIdx + 1);
    };

    let touchStartX = 0;
    const onTouchStart = (e: TouchEvent): void => {
      touchStartX = e.touches[0]?.clientX ?? 0;
    };
    const onTouchEnd = (e: TouchEvent): void => {
      const endX = e.changedTouches[0]?.clientX ?? 0;
      const dx = endX - touchStartX;
      if (Math.abs(dx) > 48) {
        if (dx < 0) showIndex(activeIdx + 1);
        else showIndex(activeIdx - 1);
      }
    };

    lightbox.addEventListener('click', onBackdrop);
    window.addEventListener('keydown', onKeyDown);
    lightboxStage?.addEventListener('touchstart', onTouchStart, { passive: true });
    lightboxStage?.addEventListener('touchend', onTouchEnd, { passive: true });

    this.cleanups.push(() => {
      prevBtn?.removeEventListener('click', onPrev);
      nextBtn?.removeEventListener('click', onNext);
      closeBtn.removeEventListener('click', close);
      lightbox.removeEventListener('click', onBackdrop);
      window.removeEventListener('keydown', onKeyDown);
      lightboxStage?.removeEventListener('touchstart', onTouchStart);
      lightboxStage?.removeEventListener('touchend', onTouchEnd);
    });
  }

  private setupOpticalCursor(): void {
    const cursor = document.getElementById('optical-cursor');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!cursor || !finePointer) return;

    cursor.classList.add('is-active');
    const moveX = gsap.quickTo(cursor, 'x', { duration: 0.12, ease: 'power3.out' });
    const moveY = gsap.quickTo(cursor, 'y', { duration: 0.12, ease: 'power3.out' });

    const onMove = (e: PointerEvent): void => {
      cursor.style.opacity = '1';
      moveX(e.clientX);
      moveY(e.clientY);
    };
    const onLeave = (): void => {
      cursor.style.opacity = '0';
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave, { passive: true });
    this.cleanups.push(() => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    });

    const onOver = (e: PointerEvent): void => {
      if (!(e.target instanceof Element)) return;
      if (e.target.closest('a, button, .stack-ledger-row')) {
        cursor.classList.add('is-hovering');
      }
    };
    const onOut = (e: PointerEvent): void => {
      if (!(e.target instanceof Element)) return;
      if (e.target.closest('a, button, .stack-ledger-row')) {
        cursor.classList.remove('is-hovering');
      }
    };
    document.addEventListener('pointerover', onOver, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    this.cleanups.push(() => {
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
    });
  }

  public getZoomPulse(): number {
    return this.zoomPulse;
  }

  public updateKineticVelocity(velocity: number, progress: number): void {
    this.kineticText.updateVelocity(velocity);
    if (!this.footerForced && progress >= 0.94) {
      this.footerForced = true;
      this.kineticText.forceRevealFooterContact();
    }
  }

  public dispose(): void {
    if (this.robothonParallaxTrigger) {
      this.robothonParallaxTrigger.kill();
      this.robothonParallaxTrigger = null;
    }
    this.mm.revert();
    this.kineticText.dispose();
    this.cleanups.forEach((fn) => fn());
    this.triggers.forEach((st) => st.kill());
  }
}
