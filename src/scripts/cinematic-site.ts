import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { createSystemsWorld } from './systems-world';

gsap.registerPlugin(ScrollTrigger);
type World = ReturnType<typeof createSystemsWorld>;

function animatePortfolio() {
  const each = (selector: string, fn: (element: HTMLElement, index: number) => void) =>
    gsap.utils.toArray<HTMLElement>(selector).forEach(fn);

  each('.work-intro h2, .systems-heading h3, .lab-intro h2, .experiment-archive article h3, .experience-heading h2, .practice-heading h2, .contact-heading h2', (element) => {
    gsap.from(element, {
      y: 48, clipPath: 'inset(0% 0% 104% 0%)', ease: 'power2.out',
      scrollTrigger: { trigger: element, start: 'top 98%', end: 'top 56%', scrub: .45 },
    });
    const italic = element.querySelector('em');
    if (italic) gsap.from(italic, {
      opacity: .18, ease: 'none',
      scrollTrigger: {trigger: element, start: 'top 88%', end: 'top 53%', scrub: .3},
    });
  });

  each('.work-exhibit', (item, index) => {
    const watermark = item.querySelector('.exhibit-watermark');
    if (watermark) gsap.fromTo(watermark, {xPercent:-7}, {
      xPercent:8, ease:'none',
      scrollTrigger:{trigger:item, start:'top bottom',end:'bottom top',scrub:.6},
    });
    const copy = item.querySelector('.exhibit-copy')!;
    gsap.from(copy.children, {
      y: 38, opacity:.25, stagger:.08, ease:'power2.out',
      scrollTrigger:{trigger:copy,start:'top 96%',end:'top 49%',scrub:.35},
    });
    const media = item.querySelector('.exhibit-media');
    if (media) gsap.from(media, {
      clipPath: index===2 ? 'inset(0 0 0 95%)' : 'inset(0 95% 0 0)', ease:'power2.out',
      scrollTrigger:{trigger:media,start:'top 99%',end:'top 55%',scrub:.4},
    });
  });

  each('.identity-diagram,.signal-map,.bombona-captures,.poker-stage,.lab-kazumi [data-image-viewer],.lab-fly pre', (item,index) => {
    gsap.from(item, {
      scale:.86, rotate:index%2 ? 3 : -3, y:45, ease:'power2.out',
      scrollTrigger:{trigger:item,start:'top bottom',end:'top 48%',scrub:.6},
    });
  });
  gsap.from('.signal-bars i', {
    scaleY:.08, transformOrigin:'bottom', stagger:.05,
    scrollTrigger:{trigger:'.signal-map',start:'top 85%', end:'center center',scrub:.4},
  });
  each('.experience-row', row => {
    const tracker={trigger:row,start:'top 95%',end:'top 62%',scrub:.4};
    gsap.fromTo(row, {'--trace':0}, {'--trace':1, ease:'none',scrollTrigger:tracker});
    gsap.from(row.children, {opacity:.25,y:34,stagger:.12,scrollTrigger:tracker});
  });
  each('.tool-groups article', column => {
    gsap.from(column.querySelectorAll('li'), {
      y:24,opacity:.15,stagger:.1,scrollTrigger:{trigger:column,start:'top 95%',end:'top 56%',scrub:.3},
    });
  });
  gsap.from('.contact-arrow', { rotation: -85, scale:.55, ease:'power2.out',
    scrollTrigger:{trigger:'.contact-section',start:'top 85%',end:'top 10%',scrub:.7},
  });
}

function init() {
  const cinema = document.querySelector<HTMLElement>('[data-cinema]');
  const stage = document.querySelector<HTMLElement>('[data-cinema-stage]');
  const canvas = document.querySelector<HTMLCanvasElement>('#systems-world');
  const projects = document.querySelector<HTMLElement>('#proyectos');
  const toggle = document.querySelector<HTMLButtonElement>('[data-motion-toggle]');
  if (!cinema || !stage || !canvas || !projects) return;
  const acts = Array.from(cinema.querySelectorAll<HTMLElement>('[data-act]'));
  const pinnedStages = [stage, ...document.querySelectorAll<HTMLElement>('[data-exhibit-stage]')];
  const originalStageStyles = new Map(pinnedStages.map((element) => [element, element.getAttribute('style')]));
  const header = document.querySelector<HTMLElement>('[data-header]');
  const progressBar = document.querySelector<HTMLElement>('[data-cinema-progress]');
  const chapterLabel = document.querySelector<HTMLElement>('[data-chapter-index]');
  const sceneLabel = document.querySelector<HTMLElement>('[data-scene-label]');
  const chapterLinks = cinema.querySelectorAll<HTMLAnchorElement>('.chapter-links a');
  const labels = ['01 / EL ORIGEN', '02 / CONSTRUIR', '03 / DARLE MUNDO', '04 / OPERAR'];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(min-width: 1100px)');
  let overrideReduced: boolean | null = null;
  let generation = 0;
  let world: World | undefined;
  let worldProgress = 0;
  let cleanMotion = () => {};
  let layoutKey = '';
  let resizeTimer: ReturnType<typeof setTimeout> | undefined;
  let cachedView: ReturnType<typeof rememberView>;
  let stableView: ReturnType<typeof rememberView>;
  let resizeView: ReturnType<typeof rememberView>;
  let resizing = false;
  let viewWidth = innerWidth;
  let viewHeight = innerHeight;
  let viewFrame = 0;
  const chapterProgress = (index: number) => index === 0 ? 0 : (index + .3) / 3.55;

  function measureLayout() {
    const fits = (height: number) => desktop.matches && height <= innerHeight - 2;
    const heroFits = acts.every((act) => {
      const style = getComputedStyle(act);
      const copy = act.querySelector<HTMLElement>('.act-copy');
      return fits((copy?.offsetHeight ?? Infinity) + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom));
    });
    const exhibits = pinnedStages.slice(1).map((element) => {
      const style = getComputedStyle(element);
      const height = (selector: string) => element.querySelector<HTMLElement>(selector)?.offsetHeight ?? 0;
      // Measure the natural grid contents, never the forced viewport or transformed image.
      return fits(parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + parseFloat(style.rowGap) * 2
        + height('.exhibit-coordinate') + Math.max(height('.exhibit-copy'), height('.exhibit-media')) + height('.exhibit-footer'));
    });
    return { heroFits, exhibits, key: [overrideReduced ?? reduced.matches, desktop.matches, heroFits, ...exhibits].join(':') };
  }

  function rememberView() {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-cinema],.work-intro,[data-work-exhibit],.systems-after,#rose,.lab-intro,[data-reel],[data-lab-scene],#trayectoria,.practice-section,#contacto,.site-footer'));
    const line = (header?.offsetHeight ?? 96) + 32;
    const element = sections.find((section) => {
      const rect = section.getBoundingClientRect();
      return rect.top <= line && rect.bottom > line;
    });
    if (!element) return undefined;
    const rect = element.getBoundingClientRect();
    let progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - innerHeight)));
    if (element === cinema) {
      const index = acts.findIndex((act) => { const bounds = act.getBoundingClientRect(); return bounds.top <= line && bounds.bottom > line; });
      progress = cinema!.classList.contains('cinema-enhanced') ? worldProgress : chapterProgress(Math.max(0, index));
    }
    return { element, progress, top: rect.top };
  }

  function restoreView(view: ReturnType<typeof rememberView>) {
    if (!view) return;
    const trigger = view.element === cinema ? ScrollTrigger.getById('cinema') : ScrollTrigger.getAll().find((item) => item.trigger === view.element && item.pin);
    if (trigger?.pin) {
      window.scrollTo({ top: trigger.start + view.progress * (trigger.end - trigger.start), behavior: 'instant' });
    } else if (view.element === cinema) {
      const act = acts[Math.min(3, Math.floor(view.progress * 3.55))];
      window.scrollTo({ top: scrollY + act.getBoundingClientRect().top - (header?.offsetHeight ?? 96), behavior: 'instant' });
    } else {
      const rect = view.element.getBoundingClientRect();
      const staticReel = view.element.hasAttribute('data-reel') && document.documentElement.dataset.motion === 'reduced';
      const offset = staticReel ? -(header?.offsetHeight ?? 96) - 16
        : view.top >= 0 ? -view.top : view.progress * Math.max(0, rect.height - innerHeight);
      window.scrollTo({ top: scrollY + rect.top + offset, behavior: 'instant' });
    }
    ScrollTrigger.update();
  }

  const sections = Array.from(document.querySelectorAll<HTMLAnchorElement>('.main-nav a')).map(link => ({
    link, section: document.querySelector<HTMLElement>(link.hash)!,
  }));
  const updateHeader = () => {
    header?.classList.toggle('is-scrolled', window.scrollY > 32);
    const limit = document.documentElement.scrollHeight - innerHeight;
    header?.style.setProperty('--read', String(Math.min(1, Math.max(0, scrollY/Math.max(1,limit)))));
    const line = innerHeight*.38;
    for (const {link,section} of sections) {
      const rect = section.getBoundingClientRect();
      if (rect.top<=line && rect.bottom>line) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    cancelAnimationFrame(viewFrame);
    viewFrame = requestAnimationFrame(() => {
      // Keep the last view from the old layout before resize reflows the document.
      if (!resizing && innerWidth === viewWidth && innerHeight === viewHeight) stableView = rememberView();
    });
  };
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  function showProgress(progress: number) {
    worldProgress = progress;
    world?.setProgress(progress);
    const chapter = Math.min(3, Math.floor(progress * 3.55 + .12));
    cinema!.dataset.progress = progress.toFixed(3);
    if (progressBar) progressBar.style.transform = 'scaleX(' + progress + ')';
    if (chapterLabel) chapterLabel.textContent = '0' + (chapter + 1) + ' / 04';
    if (sceneLabel && sceneLabel.textContent !== labels[chapter]) sceneLabel.textContent = labels[chapter];
    chapterLinks.forEach((link,i) => {
      if(i === chapter) link.setAttribute('aria-current','step');
      else link.removeAttribute('aria-current');
    });
  }

  function rebuildMotion(preserveView = false, savedView?: ReturnType<typeof rememberView>) {
    const view = savedView ?? (preserveView ? rememberView() : undefined);
    generation += 1;
    const activeGeneration = generation;
    cleanMotion();
    pinnedStages.forEach((element) => element.classList.remove('is-pinned'));
    world?.dispose();
    world = undefined;
    cinema!.classList.remove('cinema-enhanced', 'world-ready');
    const isReduced = overrideReduced ?? reduced.matches;
    const layout = measureLayout();
    layoutKey = layout.key;
    document.documentElement.dataset.motion = isReduced ? 'reduced' : 'full';
    updateHeader();
    toggle?.setAttribute('aria-pressed', String(isReduced));
    toggle?.setAttribute('aria-label', isReduced ? 'Activar movimiento' : 'Reducir movimiento');
    const label = toggle?.querySelector('.motion-label');
    const icon = toggle?.querySelector('span[aria-hidden]');
    if (icon) icon.textContent = isReduced ? '▶' : 'Ⅱ';
    if (label) label.textContent = isReduced ? 'Activar movimiento' : 'Pausar movimiento';
    if (isReduced) {
      cleanMotion = () => {};
      showProgress(0);
      ScrollTrigger.refresh();
      restoreView(view);
      stableView = rememberView();
      return;
    }

    let context: gsap.Context | undefined;
    try {
      context = gsap.context(() => {});
      context.add(() => {
        const field = cinema!.querySelector('.signal-field');
        gsap.to(field, {
          yPercent:-8, scaleY:1.38, rotation:-6, ease:'none',
          scrollTrigger:{trigger:cinema,start:'top top',end:'bottom bottom',scrub:.6},
        });
        if (layout.heroFits) {
          cinema!.classList.add('cinema-enhanced');
          gsap.set(acts, { autoAlpha: 0 });
          gsap.set(acts[0], { autoAlpha: 1 });
          const story = gsap.timeline({
            defaults: { ease: 'power2.inOut' },
            scrollTrigger: {
              id: 'cinema', trigger: cinema, pin: stage,
              start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 3.6),
              scrub: .42, anticipatePin: 1, invalidateOnRefresh: true,
              onUpdate: (self) => showProgress(self.progress),
            },
          });
          for (let i = 1; i < acts.length; i += 1) {
            story.to(acts[i - 1], { autoAlpha: 0, y: -65, filter: 'blur(5px)', duration: .35 }, i - .31);
            story.fromTo(acts[i], { autoAlpha: 0, y: 85, filter: 'blur(6px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: .36 }, i - .19);
          }
          story.to({}, { duration: .4 }, 3.15);

        } else {
          ScrollTrigger.create({ trigger: cinema, start: 'top top', end: 'bottom bottom', onUpdate: (self) => showProgress(self.progress) });
        }

        if (desktop.matches) {
          document.querySelectorAll<HTMLElement>('[data-work-exhibit]').forEach((exhibit, index) => {
            const exhibitStage = exhibit.querySelector<HTMLElement>('[data-exhibit-stage]');
            const media = exhibit.querySelector<HTMLElement>('[data-exhibit-media]');
            const meter = exhibit.querySelector<HTMLElement>('[data-exhibit-progress]');
            if (!exhibitStage || !media) return;
            const canPin = layout.exhibits[index];
            exhibitStage.classList.toggle('is-pinned', canPin);
            const direction = index === 2 ? -1 : 1;
            const sequence = gsap.timeline({
              scrollTrigger: {
                id: 'exhibit-' + index, trigger: exhibit, pin: canPin ? exhibitStage : false,
                start: canPin ? 'top top' : 'top bottom', end: canPin ? () => '+=' + Math.round(innerHeight * .75) : 'bottom top',
                scrub: .8, anticipatePin: 1, invalidateOnRefresh: true,
              },
            });
            sequence.fromTo(media,
              { rotateY: direction * -12, rotateX: 6, rotateZ: direction * -2, scale: .93 },
              { rotateY: direction, rotateX: 0, rotateZ: 0, scale: 1.015, ease: 'none', duration: 1 }, 0);
            if (meter) sequence.to(meter, { scaleX: 1, ease: 'none', duration: 1 }, 0);
          });
          document.querySelectorAll<HTMLElement>('[data-lab-scene]').forEach((scene) => {
            scene.querySelectorAll<HTMLElement>('[data-lab-image]').forEach((image) => {
              gsap.fromTo(image, { y: 18 }, {
                y: -18, ease: 'none',
                scrollTrigger: { trigger: scene, start: 'top bottom', end: 'bottom top', scrub: .8 },
              });
            });
          });
        }
        animatePortfolio();
      });
      cleanMotion = () => {
        context?.revert();
      };
    } catch (error) {
      context?.revert();
      ScrollTrigger.getAll().forEach((trigger) => {
        if (pinnedStages.includes(trigger.pin as HTMLElement)) trigger.kill(true);
      });
      // A constructor failure can leave a spacer before ScrollTrigger registers it.
      pinnedStages.forEach((element) => {
        const spacer = element.parentElement;
        if (spacer?.classList.contains('pin-spacer')) spacer.replaceWith(element);
        const original = originalStageStyles.get(element);
        if (original == null) element.removeAttribute('style');
        else element.setAttribute('style', original);
      });
      cinema!.classList.remove('cinema-enhanced');
      pinnedStages.forEach((element) => element.classList.remove('is-pinned'));
      acts.forEach((act) => { act.style.removeProperty('visibility'); act.style.removeProperty('opacity'); act.style.removeProperty('transform'); act.style.removeProperty('filter'); });
      console.warn('Scroll enhancement unavailable; readable layout retained.', error);
    }

    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!connection?.saveData) {
      void import('./systems-world').then(({ createSystemsWorld: create }) => {
        if (generation !== activeGeneration) return;
        try {
          world = create(canvas!);
          world.setProgress(worldProgress);
          cinema!.classList.add('world-ready');
        } catch (error) {
          cinema!.classList.remove('world-ready');
          console.warn('WebGL unavailable; illustrated fallback retained.', error);
        }
      }).catch((error) => console.warn('3D enhancement unavailable; illustrated fallback retained.', error));
    }
    ScrollTrigger.refresh();
    restoreView(view);
    stableView = rememberView();
  }

  const onContextLost = () => {
    cinema.classList.remove('world-ready');
    world?.dispose();
    world = undefined;
  };
  canvas.addEventListener('webglcontextlost', onContextLost);
  const onPreferenceChange = () => { overrideReduced = null; rebuildMotion(true); };
  reduced.addEventListener('change', onPreferenceChange);
  const onResize = () => {
    if (!resizing) resizeView = stableView ?? rememberView();
    resizing = true;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      ScrollTrigger.refresh();
      if (measureLayout().key !== layoutKey) rebuildMotion(false, resizeView);
      else if (innerWidth !== viewWidth) restoreView(resizeView);
      viewWidth = innerWidth;
      viewHeight = innerHeight;
      resizing = false;
      stableView = rememberView();
      resizeView = undefined;
    }, 120);
  };
  window.addEventListener('resize', onResize);
  toggle?.addEventListener('click', () => { overrideReduced = !(overrideReduced ?? reduced.matches); rebuildMotion(true); });

  function scrollToChapter(hash: string, behavior: ScrollBehavior = 'instant') {
    const trigger = ScrollTrigger.getById('cinema');
    const index = acts.findIndex((act) => '#' + act.id === hash);
    if (!trigger?.pin || index < 0) return false;
    window.scrollTo({ top: trigger.start + chapterProgress(index) * (trigger.end - trigger.start), behavior });
    return true;
  }
  // A lazy image or a pin changing height can shift an anchor mid-scroll.
  // Track only explicit jumps. Manual scrolling always takes priority.
  let jump: HTMLElement | null = null;
  let jumpTimer: ReturnType<typeof setTimeout>;
  function cancelJump() {
    clearTimeout(jumpTimer);
    jump = null;
  }
  function settleJump() {
    if (!jump) return;
    clearTimeout(jumpTimer);
    jumpTimer = setTimeout(() => {
      jump?.scrollIntoView({block:'start',behavior:'instant'});
      jump = null;
    }, 180);
  }
  function trackAnchor(hash:string) {
    cancelJump();
    if (!hash || scrollToChapter(hash)) return;
    jump = document.getElementById(hash.slice(1));
    settleJump();
  }
  const onHashChange = () => trackAnchor(location.hash);
  const navigation = new AbortController();
  const options = {signal:navigation.signal, passive:true};
  window.addEventListener('scroll',settleJump,options);
  for(const event of ['wheel','touchstart','keydown','pointerdown']) window.addEventListener(event,cancelJump,options);
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      if(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || acts.some(act=>act.id && '#'+act.id===link.hash)) return;
      trackAnchor(link.hash);
    },options);
  });
  const returningFromHistory = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type === 'back_forward';
  window.addEventListener('hashchange', onHashChange);

  document.querySelectorAll<HTMLAnchorElement>('a[href="#construir"],a[href="#entregar"],a[href="#operar"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const hash = link.getAttribute('href') ?? '';
      if (!scrollToChapter(hash, 'smooth')) return;
      event.preventDefault();
      history.pushState(null, '', hash);
    });
  });

  const copyButton = document.querySelector<HTMLButtonElement>('[data-copy-email]');
  copyButton?.addEventListener('click', () => {
    const status = document.querySelector<HTMLElement>('[data-copy-status]');
    if (!navigator.clipboard?.writeText) {
      if (status) status.textContent = 'Puedes escribir a contacto@andrusdiaz.dev.';
      return;
    }
    void navigator.clipboard.writeText(copyButton.dataset.email ?? 'contacto@andrusdiaz.dev').then(() => {
      if (status) status.textContent = 'Correo copiado. Nos leemos pronto.';
    }).catch(() => { if (status) status.textContent = 'Puedes escribir a contacto@andrusdiaz.dev.'; });
  });

  const dialog = document.querySelector<HTMLDialogElement>('[data-image-dialog]');
  const dialogImage = dialog?.querySelector<HTMLImageElement>('[data-image-dialog-content]');
  const dialogTitle = dialog?.querySelector<HTMLElement>('[data-image-dialog-title]');
  const dialogCaption = dialog?.querySelector<HTMLElement>('[data-image-dialog-caption]');
  document.querySelectorAll<HTMLAnchorElement>('[data-image-viewer]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (!dialog || !dialogImage || !dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin) return;
      event.preventDefault();
      dialogImage.src = url.href;
      dialogImage.alt = link.dataset.imageAlt ?? link.querySelector('img')?.alt ?? 'Captura del proyecto';
      if (dialogTitle) dialogTitle.textContent = link.dataset.imageTitle ?? 'Captura del proyecto';
      if (dialogCaption) dialogCaption.textContent = dialogImage.alt;
      dialog.showModal();
    });
  });
  dialog?.querySelector('[data-close-image]')?.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog?.addEventListener('close', () => dialogImage?.removeAttribute('src'));

  // Image dimensions are present in Astro's markup. Refresh only if the
  // actual media box changes, instead of interrupting every anchor jump.
  const mediaObserver = new ResizeObserver(() => {
    if (!jump && !resizing) onResize();
  });
  document.querySelectorAll('[data-exhibit-media]').forEach(media => mediaObserver.observe(media));

  const rose = document.querySelector<HTMLCanvasElement>('[data-rose]');
  let disposeRose: (() => void) | undefined;
  const loadRose = new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting || !rose) return;
    observer.disconnect();
    void import('./rose-preview').then(({previewRose}) => { disposeRose = previewRose(rose); });
  }, {rootMargin: '650px'});
  if (rose) loadRose.observe(rose);
  document.querySelectorAll('.experience-main details').forEach(detail => {
    detail.addEventListener('toggle', () => ScrollTrigger.refresh());
  });
  rebuildMotion();
  if (document.documentElement.dataset.motion === 'full' && scrollY < 5 && !location.hash) {
    gsap.from('.act-intro .act-copy > *', { y:30, opacity:0, duration:.82, stagger:.085, ease:'power3.out', clearProps:'transform,opacity' });
  }
  void document.fonts?.ready.then(() => { onResize(); if (!returningFromHistory) requestAnimationFrame(onHashChange); });
  if (!returningFromHistory) requestAnimationFrame(onHashChange);
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) cachedView = rememberView();
    generation += 1;
    cleanMotion();
    world?.dispose();
    world = undefined;
    cinema.classList.remove('cinema-enhanced', 'world-ready');
    pinnedStages.forEach((element) => element.classList.remove('is-pinned'));
    clearTimeout(resizeTimer);
    cancelAnimationFrame(viewFrame);
    resizing = false;
    // Keep lifecycle listeners when this document is stored in the back/forward cache.
    if (event.persisted) return;
    mediaObserver.disconnect();
    navigation.abort();
    cancelJump();
    loadRose.disconnect();
    disposeRose?.();
    window.removeEventListener('scroll', updateHeader);
    reduced.removeEventListener('change', onPreferenceChange);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('hashchange', onHashChange);
    canvas.removeEventListener('webglcontextlost', onContextLost);
  });
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    updateHeader();
    rebuildMotion(false, cachedView);
    cachedView = undefined;
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
else init();
