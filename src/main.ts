import './styles/main.css';
import './styles/animations.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { renderPortfolioSections } from './ui/RenderSections';
import { TelemetryHUD } from './ui/TelemetryHUD';
import { FluidStage } from './webgl/FluidStage';
import { SmoothScroll } from './motion/SmoothScroll';
import { ScrollChoreography } from './motion/ScrollChoreography';

gsap.registerPlugin(ScrollTrigger);

function bootstrap(): void {
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  window.scrollTo(0, 0);

  // 1. Render semantic editorial architecture
  renderPortfolioSections();

  // 2. Mount Per-Pixel FBO FluidStage + Watch Dogs 2 Spatial Vector Overlay
  const stageCanvas = document.getElementById('webgl-stage') as HTMLCanvasElement | null;
  if (!stageCanvas) {
    throw new Error('Missing #webgl-stage canvas element.');
  }
  const fluidStage = new FluidStage(stageCanvas);

  // 3. Initialize universal Lenis Smooth Scroll
  const smoothScroll = new SmoothScroll();

  // 4. Initialize optical transitions, glyph decode typography, and adaptive color grading
  const choreography = new ScrollChoreography(fluidStage);

  const resumeAllLoops = (): void => {
    smoothScroll.resume();
    fluidStage.ensureActive();
    gsap.ticker.wake();
    ScrollTrigger.update();
  };

  const telemetryHud = new TelemetryHUD(resumeAllLoops);

  // 5. Unified 60fps RAF Loop via gsap.ticker (never torn down on beforeunload / mailto)
  const unifiedTick = (timeSeconds: number): void => {
    smoothScroll.tick(timeSeconds);
    const velocity = smoothScroll.getVelocity();
    const progress = smoothScroll.getProgress();

    fluidStage.setScrollState(velocity, choreography.getZoomPulse(), progress);
    fluidStage.render();

    telemetryHud.updateScrollProgress(progress);
    choreography.updateKineticVelocity(velocity, progress);
  };

  gsap.ticker.add(unifiedTick);

  let refreshTimerId = 0;
  const onWindowFocusOrShow = (): void => {
    resumeAllLoops();
    window.clearTimeout(refreshTimerId);
    refreshTimerId = window.setTimeout(() => {
      ScrollTrigger.refresh(true);
    }, 60);
  };

  const onVisibilityChange = (): void => {
    if (!document.hidden) onWindowFocusOrShow();
  };

  window.addEventListener('focus', onWindowFocusOrShow, { passive: true });
  window.addEventListener('pageshow', onWindowFocusOrShow, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange, { passive: true });

  document.fonts.ready.then(() => {
    ScrollTrigger.refresh();
  });

  // Prevent duplicate stacked animation loops across Vite HMR reloads
  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      window.clearTimeout(refreshTimerId);
      window.removeEventListener('focus', onWindowFocusOrShow);
      window.removeEventListener('pageshow', onWindowFocusOrShow);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      gsap.ticker.remove(unifiedTick);
      choreography.dispose();
      telemetryHud.dispose();
      smoothScroll.dispose();
      fluidStage.dispose();
    });
  }
}

bootstrap();
