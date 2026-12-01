import { createShowroomEngine } from './engine.js';

/**
 * VALKYRIA V12 — Master Showroom Director
 * Coordinates Lenis, GSAP ScrollTrigger camera choreography,
 * split-char reveals, magnetic springs, press-to-ignite ring, and Atelier HUD.
 */
function initShowroom() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const Lenis = window.Lenis;

  if (gsap && ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  const engine = createShowroomEngine(document.getElementById('showroom-canvas'));
  if (!engine) return;

  let isFreeOrbit = false;

  // ------------------------------------------------------------------------
  // 1. Live Telemetry Updater
  // ------------------------------------------------------------------------
  const teleSpeed = document.getElementById('tele-speed');
  const teleDownforce = document.getElementById('tele-downforce');
  const teleWing = document.getElementById('tele-wing');
  const teleEngine = document.getElementById('tele-engine');

  function refreshTelemetry() {
    const t = engine.getTelemetry();
    if (teleSpeed) teleSpeed.textContent = `${t.speed} km/h`;
    if (teleDownforce) teleDownforce.textContent = `${t.downforce} kg`;
    if (teleWing) teleWing.textContent = `${t.wingPitch}°`;
    if (teleEngine) teleEngine.textContent = t.engine;
  }
  refreshTelemetry();

  // ------------------------------------------------------------------------
  // 2. Smooth Inertial Scroll (Lenis + GSAP Sync)
  // ------------------------------------------------------------------------
  let lenis = null;
  if (Lenis && !prefersReducedMotion) {
    lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    lenis.on('scroll', () => {
      ScrollTrigger?.update();
    });

    if (gsap) {
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => {
        lenis.raf(t);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  }

  // ------------------------------------------------------------------------
  // 3. Split-Character Hero Reveal & Magnetic Springs
  // ------------------------------------------------------------------------
  if (gsap && !prefersReducedMotion) {
    const heroLines = document.querySelectorAll('[data-split-chars] .line-inner');
    const chars = [];

    heroLines.forEach((line) => {
      const text = line.textContent;
      line.textContent = '';
      for (const ch of text) {
        const span = document.createElement('span');
        span.className = 'char-span';
        span.textContent = ch === ' ' ? '\u00A0' : ch;
        line.appendChild(span);
        chars.push(span);
      }
    });

    if (chars.length) {
      gsap.from(chars, {
        yPercent: 110,
        rotateZ: 5,
        opacity: 0,
        duration: 1.0,
        stagger: 0.03,
        ease: 'expo.out',
        clearProps: 'transform,opacity',
      });
    }

    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      const mx = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'elastic.out(1, 0.45)' });
      const my = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'elastic.out(1, 0.45)' });

      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * 0.22);
        my((e.clientY - (r.top + r.height / 2)) * 0.22);
      });

      el.addEventListener('pointerleave', () => {
        mx(0);
        my(0);
      });
    });
  }

  // ------------------------------------------------------------------------
  // 4. Scroll-Driven Camera Rail Across Chapters
  // ------------------------------------------------------------------------
  const camBtns = document.querySelectorAll('.cam-btn[data-cam]');

  function setActiveCamPill(camName) {
    camBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.cam === camName));
  }

  if (gsap && ScrollTrigger) {
    document.querySelectorAll('[data-camera-stage]').forEach((section) => {
      const stage = section.dataset.cameraStage;
      ScrollTrigger.create({
        trigger: section,
        start: 'top 55%',
        end: 'bottom 45%',
        onEnter: () => {
          if (!isFreeOrbit) {
            engine.setCameraPreset(stage);
            setActiveCamPill(stage === 'atelier' ? 'hero' : stage);
          }
        },
        onEnterBack: () => {
          if (!isFreeOrbit) {
            engine.setCameraPreset(stage);
            setActiveCamPill(stage === 'atelier' ? 'hero' : stage);
          }
        },
      });
    });
  }

  // ------------------------------------------------------------------------
  // 5. Environment Switcher (Rotunda / Salt Flat / Night Vault)
  // ------------------------------------------------------------------------
  const ctrlSpeed = document.getElementById('ctrl-speed');
  const valSpeed = document.getElementById('val-speed');

  function syncSpeedUI(kmh) {
    if (ctrlSpeed) ctrlSpeed.value = String(kmh);
    if (valSpeed) valSpeed.textContent = `${Math.round(kmh)} km/h`;
    engine.setSpeed(kmh);
    refreshTelemetry();
  }

  document.querySelectorAll('.env-pill[data-env-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const env = btn.dataset.envBtn;
      document.querySelectorAll('.env-pill').forEach((p) => p.classList.remove('is-active'));
      btn.classList.add('is-active');
      engine.setEnvironment(env);

      // Entering Salt Flat automatically launches proving roll if stationary
      if (env === 'saltflat' && Number(ctrlSpeed?.value || 0) === 0) {
        syncSpeedUI(160);
      }
    });
  });

  // ------------------------------------------------------------------------
  // 6. Free 360° Studio Mode & Quick Camera Presets
  // ------------------------------------------------------------------------
  const freeOrbitBtn = document.getElementById('btn-free-orbit');
  freeOrbitBtn?.addEventListener('click', () => {
    isFreeOrbit = !isFreeOrbit;
    freeOrbitBtn.setAttribute('aria-pressed', String(isFreeOrbit));
    engine.setFreeOrbit(isFreeOrbit);
  });

  camBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cam = btn.dataset.cam;
      setActiveCamPill(cam);
      engine.setCameraPreset(cam);
    });
  });

  // ------------------------------------------------------------------------
  // 7. Coachbuilder Paint Swatches & Wheel Finishes
  // ------------------------------------------------------------------------
  const paintNameEl = document.getElementById('paint-name');

  document.querySelectorAll('.paint-swatch[data-paint]').forEach((swatch) => {
    swatch.addEventListener('click', () => {
      document.querySelectorAll('.paint-swatch').forEach((s) => s.classList.remove('is-active'));
      swatch.classList.add('is-active');
      engine.setPaint(swatch.dataset.paint);
      if (paintNameEl) paintNameEl.textContent = `${swatch.dataset.name} Metallic`;
    });
  });

  document.querySelectorAll('.chip-btn[data-rim]').forEach((chip) => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.chip-btn').forEach((c) => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      engine.setRimFinish(chip.dataset.rim);
    });
  });

  // ------------------------------------------------------------------------
  // 8. Mechanical Articulation & Visual Shaders
  // ------------------------------------------------------------------------
  function wireToggle(id, onLabel, offLabel, cb) {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(next));
      const pill = btn.querySelector('.state-pill');
      if (pill) pill.textContent = next ? onLabel : offLabel;
      cb(next);
      refreshTelemetry();
    });
  }

  wireToggle('tog-doors', 'Open', 'Closed', (v) => engine.setDoorsOpen(v));
  wireToggle('tog-wing', 'Deployed', 'Stowed', (v) => engine.setWingDeployed(v));
  wireToggle('tog-wind', 'Active', 'Off', (v) => engine.setWindTunnel(v));
  wireToggle('tog-xray', 'X-Ray', 'Solid', (v) => engine.setXRay(v));

  // ------------------------------------------------------------------------
  // 9. Proving Velocity & Studio Light-Bar Sliders
  // ------------------------------------------------------------------------
  ctrlSpeed?.addEventListener('input', (e) => {
    syncSpeedUI(parseFloat(e.target.value));
  });

  const ctrlLight = document.getElementById('ctrl-light');
  const valLight = document.getElementById('val-light');
  ctrlLight?.addEventListener('input', (e) => {
    const deg = parseFloat(e.target.value);
    if (valLight) valLight.textContent = `${Math.round(deg)}°`;
    engine.setLightAngle(deg);
  });

  // ------------------------------------------------------------------------
  // 10. Press-and-Hold V12 Ignition Ring + Cold Start + Rev + PNG Render
  // ------------------------------------------------------------------------
  const igniteHoldBtn = document.getElementById('btn-ignite-hold');
  const igniteArc = document.getElementById('ignite-arc');
  const igniteLabel = document.getElementById('ignite-label');
  const ARC_LEN = 176;
  let holdTimer = null;
  let holdStart = 0;

  function fireIgnition() {
    engine.igniteEngine();
    if (igniteLabel) igniteLabel.innerHTML = 'V12<br/>Live';
    if (igniteArc) igniteArc.style.strokeDashoffset = '0';
    refreshTelemetry();
  }

  function stepHold() {
    const elapsed = performance.now() - holdStart;
    const pct = Math.min(1, elapsed / 720);
    if (igniteArc) igniteArc.style.strokeDashoffset = String(ARC_LEN * (1 - pct));
    if (pct >= 1) {
      holdTimer = null;
      fireIgnition();
    } else {
      holdTimer = requestAnimationFrame(stepHold);
    }
  }

  function cancelHold() {
    if (holdTimer) {
      cancelAnimationFrame(holdTimer);
      holdTimer = null;
      if (igniteArc) igniteArc.style.strokeDashoffset = String(ARC_LEN);
    }
  }

  igniteHoldBtn?.addEventListener('pointerdown', () => {
    holdStart = performance.now();
    holdTimer = requestAnimationFrame(stepHold);
  });
  igniteHoldBtn?.addEventListener('pointerup', cancelHold);
  igniteHoldBtn?.addEventListener('pointerleave', cancelHold);
  igniteHoldBtn?.addEventListener('pointercancel', cancelHold);

  // Quick Ignition button in Hero
  document.getElementById('btn-quick-ignite')?.addEventListener('click', fireIgnition);

  // Rev V12 Throttle
  document.getElementById('btn-rev')?.addEventListener('click', () => {
    engine.revEngine();
    if (igniteLabel) igniteLabel.innerHTML = 'V12<br/>Live';
    if (igniteArc) igniteArc.style.strokeDashoffset = '0';
    refreshTelemetry();
  });

  // Capture Studio Render PNG
  const snapshotMsg = document.getElementById('snapshot-msg');
  document.getElementById('btn-snapshot')?.addEventListener('click', () => {
    const dataUrl = engine.captureRender();
    const a = document.createElement('a');
    a.download = `valkyria-v12-studio-${Date.now()}.png`;
    a.href = dataUrl;
    a.click();
    if (snapshotMsg) {
      snapshotMsg.textContent = 'Studio PNG saved!';
      setTimeout(() => {
        snapshotMsg.textContent = '';
      }, 3000);
    }
  });

  // Smooth Anchor Scroll
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const target = anchor.getAttribute('href');
      if (!target || target === '#') return;
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(target, { duration: 1.3 });
      } else {
        document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initShowroom);
} else {
  initShowroom();
}
