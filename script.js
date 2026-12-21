/* Fanny Bulley Portfolio: interactions and 3D hero */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Footer year ---------- */
  document.getElementById("year").textContent = new Date().getFullYear();

  /* ---------- Nav: scrolled state + mobile menu ---------- */
  const nav = document.querySelector(".nav");
  const toggle = document.querySelector(".nav__toggle");
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
  document.querySelectorAll(".nav__links a").forEach((a) =>
    a.addEventListener("click", () => { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); })
  );

  /* ---------- Scroll progress, nav state, timeline fill ---------- */
  const progress = document.querySelector(".progress");
  const timeline = document.querySelector(".timeline");
  const timelineFill = document.querySelector(".timeline__line span");
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (scrollY / max) * 100 + "%";
    nav.classList.toggle("scrolled", scrollY > 20);
    if (timeline) {
      const r = timeline.getBoundingClientRect();
      const p = Math.min(Math.max((innerHeight * 0.6 - r.top) / r.height, 0), 1);
      timelineFill.style.height = p * 100 + "%";
    }
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Reveal on scroll (staggered) ---------- */
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const siblings = [...e.target.parentElement.children].filter((c) => c.classList.contains("reveal"));
      e.target.style.transitionDelay = Math.min(siblings.indexOf(e.target), 5) * 90 + "ms";
      e.target.classList.add("visible");
      revealObs.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".reveal").forEach((el) => revealObs.observe(el));

  /* ---------- Count-up stats ---------- */
  const countObs = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target, target = +el.dataset.count, suffix = el.dataset.suffix || "";
      const t0 = performance.now(), dur = 1600;
      const tick = (now) => {
        const p = Math.min((now - t0) / dur, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      countObs.unobserve(el);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll("[data-count]").forEach((el) => countObs.observe(el));

  /* ---------- Rotating role line (smooth fade) ---------- */
  const typed = document.querySelector(".typed");
  if (typed && !reduceMotion) {
    const words = JSON.parse(typed.dataset.words);
    let w = 0;
    setInterval(() => {
      typed.classList.add("out");
      setTimeout(() => {
        w = (w + 1) % words.length;
        typed.textContent = words[w];
        typed.classList.remove("out");
      }, 450);
    }, 3000);
  }

  /* ---------- 3D tilt on cards ---------- */
  if (finePointer && !reduceMotion) {
    document.querySelectorAll(".tilt").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.transition = "transform 0.1s linear, border-color 0.3s";
        el.style.transform = `rotateX(${(0.5 - y) * 10}deg) rotateY(${(x - 0.5) * 12}deg) translateZ(0)`;
        el.style.setProperty("--mx", x * 100 + "%");
        el.style.setProperty("--my", y * 100 + "%");
      });
      el.addEventListener("mouseleave", () => {
        el.style.transition = "";
        el.style.transform = "";
      });
    });
  }

  /* ---------- Cursor glow ---------- */
  const glow = document.querySelector(".cursor-glow");
  if (finePointer && glow) {
    addEventListener("mousemove", (e) => { glow.style.left = e.clientX + "px"; glow.style.top = e.clientY + "px"; }, { passive: true });
  }

  /* ---------- Contact form ---------- */
  const form = document.getElementById("contact-form");
  const status = form.querySelector(".form__status");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const action = form.getAttribute("action");
    if (action) {
      status.textContent = "Sending…";
      try {
        const res = await fetch(action, { method: "POST", body: data, headers: { Accept: "application/json" } });
        status.textContent = res.ok ? "Thank you! Your message has been sent. I'll reply soon." : "Something went wrong. Please email me directly.";
        if (res.ok) form.reset();
      } catch { status.textContent = "Something went wrong. Please email me directly."; }
      return;
    }
    const subject = encodeURIComponent(`Enquiry from ${data.get("name")} via your portfolio`);
    const body = encodeURIComponent(`${data.get("message")}\n\n${data.get("name")}\n${data.get("email")}\n${data.get("company") || ""}`);
    location.href = `mailto:${form.dataset.email}?subject=${subject}&body=${body}`;
    status.textContent = "Opening your email app…";
  });

  /* ================= 3D HERO SCENE (Three.js) ================= */
  const canvas = document.getElementById("hero-3d");
  if (!canvas || typeof THREE === "undefined") return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch { return; } // No WebGL: the page still looks complete without it.

  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x070b18, 0.045);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  const GOLD = 0xf3b955, TEAL = 0x4fd1c5, ROSE = 0xf08a7e;

  // Group that holds the 3D halo (centred on the photo)
  const hero = new THREE.Group();
  scene.add(hero);

  // Lights
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  const keyLight = new THREE.PointLight(GOLD, 2.2, 30); keyLight.position.set(4, 4, 6); scene.add(keyLight);
  const rimLight = new THREE.PointLight(TEAL, 2.0, 30); rimLight.position.set(-5, -3, 4); scene.add(rimLight);
  const backLight = new THREE.PointLight(ROSE, 1.4, 30); backLight.position.set(0, 2, -6); scene.add(backLight);

  // round, soft particle sprite
  const dot = document.createElement("canvas"); dot.width = dot.height = 64;
  const g = dot.getContext("2d"), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(255,255,255,1)"); grd.addColorStop(0.4, "rgba(255,255,255,0.6)"); grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const dotTex = new THREE.CanvasTexture(dot);

  // Wireframe shell
  const shell = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(2.05, 1)),
    new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.35 })
  );
  hero.add(shell);

  // Glowing vertices on the shell
  const shellPts = new THREE.Points(
    new THREE.IcosahedronGeometry(2.05, 1),
    new THREE.PointsMaterial({ color: GOLD, size: 0.22, map: dotTex, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  hero.add(shellPts);

  // Orbit rings
  const makeRing = (radius, color, tiltX, tiltY) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius, 0.012, 8, 180),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
    );
    ring.rotation.set(tiltX, tiltY, 0);
    hero.add(ring);
    return ring;
  };
  const ring1 = makeRing(2.8, TEAL, Math.PI / 2.4, 0.3);
  const ring2 = makeRing(3.25, GOLD, Math.PI / 1.8, -0.5);

  // Little satellites travelling on the rings
  const makeSat = (color) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), new THREE.MeshBasicMaterial({ color }));
    hero.add(m);
    return m;
  };
  const sat1 = makeSat(TEAL), sat2 = makeSat(GOLD);

  // Star / particle field
  const COUNT = innerWidth < 700 ? 700 : 1600;
  const positions = new Float32Array(COUNT * 3);
  const colors = new Float32Array(COUNT * 3);
  const palette = [new THREE.Color(GOLD), new THREE.Color(TEAL), new THREE.Color(0xffffff), new THREE.Color(ROSE)];
  for (let i = 0; i < COUNT; i++) {
    const r = 6 + Math.random() * 18, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(ph) * Math.cos(th);
    positions[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
    positions[i * 3 + 2] = Math.min(r * Math.cos(ph) - 4, 2);
    const c = palette[(Math.random() * palette.length) | 0];
    colors.set([c.r, c.g, c.b], i * 3);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.09, map: dotTex, vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(stars);

  // Layout: centre the 3D halo on Fanny's photo, sized to fit around it
  const photo = document.querySelector(".hero__photo");
  const layout = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (!photo) return;
    const cr = canvas.getBoundingClientRect(), pr = photo.getBoundingClientRect();
    const cx = pr.left + pr.width / 2 - cr.left, cy = pr.top + pr.width / 2 - cr.top; // frame is square
    const v = new THREE.Vector3((cx / w) * 2 - 1, -(cy / h) * 2 + 1, 0.5).unproject(camera);
    const dir = v.sub(camera.position).normalize();
    hero.position.copy(camera.position).add(dir.multiplyScalar(-camera.position.z / dir.z));
    const worldPerPx = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z) / h;
    const photoRadius = (pr.width / 2) * worldPerPx;
    hero.scale.setScalar((photoRadius * 1.18) / 2.05);
  };
  addEventListener("resize", layout);
  addEventListener("load", layout);
  setTimeout(layout, 1400); // re-measure after the photo's fade-in finishes
  layout();

  // Mouse parallax
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener("pointermove", (e) => {
    mouse.tx = (e.clientX / innerWidth - 0.5) * 2;
    mouse.ty = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  // Only render while the hero is on screen
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) requestAnimationFrame(frame); }).observe(canvas);

  const clock = new THREE.Clock();
  function frame() {
    if (!visible) return;
    const t = clock.getElapsedTime();
    const speed = reduceMotion ? 0.15 : 1;

    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;

    shell.rotation.y = shellPts.rotation.y = -t * 0.12 * speed;
    shell.rotation.x = shellPts.rotation.x = t * 0.08 * speed;
    ring1.rotation.z = t * 0.2 * speed;
    ring2.rotation.z = -t * 0.15 * speed;

    // satellites follow their ring planes
    const a1 = t * 0.9 * speed, a2 = -t * 0.6 * speed + 2;
    sat1.position.set(Math.cos(a1) * 2.8, Math.sin(a1) * 2.8, 0).applyEuler(ring1.rotation);
    sat2.position.set(Math.cos(a2) * 3.25, Math.sin(a2) * 3.25, 0).applyEuler(ring2.rotation);

    // tilt the halo toward the mouse
    hero.rotation.y = mouse.x * 0.35;
    hero.rotation.x = mouse.y * 0.25;

    stars.rotation.y = t * 0.015 * speed + mouse.x * 0.05;
    stars.rotation.x = mouse.y * 0.03;

    keyLight.position.x = 4 + Math.sin(t * 0.7) * 2;
    rimLight.position.y = -3 + Math.cos(t * 0.5) * 2;

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
