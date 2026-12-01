(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.primary-navigation');

  const setMenu = (open) => {
    if (!toggle || !navigation) return;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    navigation.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
  };

  toggle?.addEventListener('click', () => {
    setMenu(toggle.getAttribute('aria-expanded') !== 'true');
  });

  navigation?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMenu(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setMenu(false);
  });

  const updateHeader = () => {
    header?.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  const revealItems = [...document.querySelectorAll('.reveal')];
  let revealObserver = null;
  if ('IntersectionObserver' in window && !reducedMotion) {
    document.documentElement.classList.add('js-ready');
    revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  document.querySelectorAll('[data-local-photo]').forEach((photo) => {
    const markLoaded = () => {
      if (photo.naturalWidth > 0) {
        photo.classList.add('is-loaded');
        photo.closest('.hero-art')?.classList.add('has-photo');
      }
      else photo.classList.add('is-missing');
    };
    photo.addEventListener('load', markLoaded, { once: true });
    photo.addEventListener('error', markLoaded, { once: true });
    if (photo.complete) markLoaded();
  });

  const year = document.querySelector('#current-year');
  if (year) year.textContent = String(new Date().getFullYear());

  const schoolLifeForm = document.querySelector('#school-life-form');
  const schoolLifeStatus = document.querySelector('#school-life-status');
  schoolLifeForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!schoolLifeForm.reportValidity()) return;

    const values = new FormData(schoolLifeForm);
    const name = String(values.get('nom') || '').trim() || 'Non renseigné';
    const replyEmail = String(values.get('email') || '').trim();
    const topic = String(values.get('sujet') || 'Question sur la vie scolaire');
    const message = String(values.get('message') || '').trim();
    const body = [
      `Nom du parent ou responsable : ${name}`,
      `E-mail pour la réponse : ${replyEmail}`,
      `Sujet : ${topic}`,
      '',
      'Message :',
      message
    ].join('\n');
    const recipient = schoolLifeForm.getAttribute('action').replace(/^mailto:/i, '');
    const mailto = `mailto:${recipient}?subject=${encodeURIComponent(`[Vie scolaire] ${topic}`)}&body=${encodeURIComponent(body)}`;

    if (schoolLifeStatus) {
      schoolLifeStatus.textContent = 'Votre messagerie s’ouvre avec le message préparé. Appuyez sur « Envoyer » pour le transmettre.';
    }
    window.location.href = mailto;
  });

  if (reducedMotion) return;

  const loadScript = (src) => new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  const startGsap = async () => {
    const gsapReady = await loadScript('https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/gsap.min.js');
    if (!gsapReady) return;
    const triggerReady = await loadScript('https://cdn.jsdelivr.net/npm/gsap@3.15.1/dist/ScrollTrigger.min.js');
    if (!triggerReady || !window.gsap || !window.ScrollTrigger) return;

    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);

    if (revealObserver) {
      revealObserver.disconnect();
      const pendingReveals = revealItems.filter((item) => !item.classList.contains('is-visible'));
      pendingReveals.forEach((item) => {
        item.style.transition = 'none';
        gsap.fromTo(item, { autoAlpha: 0, y: 24 }, {
          autoAlpha: 1,
          y: 0,
          duration: 0.82,
          ease: 'power3.out',
          immediateRender: false,
          scrollTrigger: { trigger: item, start: 'top 88%', once: true },
          onComplete: () => {
            item.classList.add('is-visible');
            gsap.set(item, { clearProps: 'opacity,visibility,transform' });
            item.style.removeProperty('transition');
          }
        });
      });
      ScrollTrigger.refresh();
    }

    const hero = document.querySelector('.hero');
    const photo = document.querySelector('.hero-photo');
    if (hero && photo) {
      gsap.to(photo, {
        scale: 1.075,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.7 }
      });
    }
    document.querySelectorAll('.hero-orbit').forEach((orbit, index) => {
      gsap.to(orbit, {
        rotation: `+=${index ? -8 : 8}`,
        ease: 'none',
        scrollTrigger: { trigger: hero || orbit, start: 'top top', end: 'bottom top', scrub: 1 }
      });
    });
  };

  startGsap();

  const motionModule = document.createElement('script');
  motionModule.type = 'module';
  motionModule.textContent = `
    const loadThree = async () => {
      try {
        const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js');
        const host = document.querySelector('.hero-art');
        if (!host) return;

        const canvas = document.createElement('canvas');
        canvas.setAttribute('aria-hidden', 'true');
        Object.assign(canvas.style, {
          position: 'absolute', inset: '0', width: '100%', height: '100%',
          zIndex: '4', pointerEvents: 'none', opacity: '0.42'
        });
        host.appendChild(canvas);

        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setClearColor(0x000000, 0);
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
        camera.position.z = 5;

        const count = 64;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);
        const base = [];
        const palette = [new THREE.Color('#c9a17e'), new THREE.Color('#8f7157'), new THREE.Color('#ead7c3')];
        for (let i = 0; i < count; i += 1) {
          const x = Math.random() * 2 - 1;
          const y = Math.random() * 2 - 1;
          const phase = Math.random() * Math.PI * 2;
          base.push({ x, y, phase });
          positions[i * 3] = x;
          positions[i * 3 + 1] = y;
          positions[i * 3 + 2] = 0;
          const color = palette[i % palette.length];
          colors[i * 3] = color.r;
          colors[i * 3 + 1] = color.g;
          colors[i * 3 + 2] = color.b;
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        const material = new THREE.PointsMaterial({
          size: 2.3, sizeAttenuation: false, vertexColors: true,
          transparent: true, opacity: 0.8, depthWrite: false
        });
        const dust = new THREE.Points(geometry, material);
        scene.add(dust);

        const resize = () => {
          const width = Math.max(1, host.clientWidth);
          const height = Math.max(1, host.clientHeight);
          const aspect = width / height;
          camera.left = -aspect;
          camera.right = aspect;
          camera.top = 1;
          camera.bottom = -1;
          camera.updateProjectionMatrix();
          renderer.setSize(width, height, false);
        };
        resize();
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(host);

        let frame = 0;
        let lastPaint = 0;
        const render = (now) => {
          if (document.hidden) {
            frame = 0;
            return;
          }
          frame = requestAnimationFrame(render);
          if (now - lastPaint < 33) return;
          lastPaint = now;
          const elapsed = now * 0.00018;
          for (let i = 0; i < count; i += 1) {
            positions[i * 3] = base[i].x + Math.sin(elapsed + base[i].phase) * 0.018;
            positions[i * 3 + 1] = base[i].y + Math.cos(elapsed * 1.3 + base[i].phase) * 0.028;
          }
          geometry.attributes.position.needsUpdate = true;
          renderer.render(scene, camera);
        };
        frame = requestAnimationFrame(render);
        document.addEventListener('visibilitychange', () => {
          if (document.hidden && frame) {
            cancelAnimationFrame(frame);
            frame = 0;
          }
          if (!document.hidden && !frame) frame = requestAnimationFrame(render);
        });
      } catch (_) {
        // Keep the page usable when WebGL or the external library is unavailable.
      }
    };

    const loadFramerMotion = async () => {
      try {
        const [ReactModule, ReactDOMModule, MotionModule] = await Promise.all([
          import('https://cdn.jsdelivr.net/npm/react@19.3.1/+esm'),
          import('https://cdn.jsdelivr.net/npm/react-dom@19.3.1/client/+esm'),
          import('https://cdn.jsdelivr.net/npm/motion@14.14.0/react/+esm')
        ]);
        const React = ReactModule.default || ReactModule;
        const createRoot = ReactDOMModule.createRoot || ReactDOMModule.default?.createRoot;
        const motion = MotionModule.default?.motion || MotionModule.default || MotionModule.motion;
        const host = document.querySelector('.hero-art');
        if (!React.createElement || !createRoot || !motion?.span || !host) return;

        const layer = document.createElement('div');
        layer.setAttribute('aria-hidden', 'true');
        Object.assign(layer.style, {
          position: 'absolute', inset: '0', zIndex: '5',
          overflow: 'visible', pointerEvents: 'none'
        });
        host.appendChild(layer);

        const accents = [
          { left: '10%', top: '28%', size: 7, duration: 5.2, delay: 0 },
          { right: '13%', top: '34%', size: 5, duration: 6.3, delay: 0.7 },
          { left: '17%', bottom: '21%', size: 6, duration: 5.8, delay: 1.1 }
        ];
        const sparkles = accents.map((accent) => React.createElement(motion.span, {
          key: accent.left || accent.right,
          initial: { opacity: 0, scale: 0.65 },
          animate: { opacity: [0.28, 0.78, 0.28], scale: [0.88, 1.12, 0.88], y: [0, -9, 0] },
          transition: { duration: accent.duration, delay: accent.delay, repeat: Infinity, ease: 'easeInOut' },
          style: {
            position: 'absolute', display: 'block', width: accent.size, height: accent.size,
            borderRadius: '50%', background: '#d6b18e', boxShadow: '0 0 16px rgba(214,177,142,.55)',
            left: accent.left, right: accent.right, top: accent.top, bottom: accent.bottom
          }
        }));
        createRoot(layer).render(React.createElement(React.Fragment, null, ...sparkles));
      } catch (_) {
        // Framer Motion is decorative; its failure does not affect navigation or content.
      }
    };

    Promise.all([loadThree(), loadFramerMotion()]);
  `;
  document.head.appendChild(motionModule);
})();
