(() => {
  const canvas = document.getElementById("sim");
  const ctx = canvas.getContext("2d");

  const countInput = document.getElementById("count");
  const gravityInput = document.getElementById("gravity");
  const dampingInput = document.getElementById("damping");

  const countValue = document.getElementById("countValue");
  const gravityValue = document.getElementById("gravityValue");
  const dampingValue = document.getElementById("dampingValue");

  const statsEl = document.getElementById("stats");

  let bodies = [];
  let pointer = { x: canvas.width / 2, y: canvas.height / 2, active: false, repel: false };
  let trailOn = true;
  let lastTick = performance.now();
  let frame = 0;

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  function reseed() {
    const count = Number(countInput.value);
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;

    bodies = Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2 + random(-0.25, 0.25);
      const radius = random(35, Math.min(canvas.width, canvas.height) * 0.42);
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      const tangential = 0.16 + 125 / (radius + 40);
      const vx = -Math.sin(angle) * tangential * random(0.8, 1.15);
      const vy = Math.cos(angle) * tangential * random(0.8, 1.15);
      return {
        x,
        y,
        vx,
        vy,
        m: random(0.7, 3.7),
        hue: Math.floor(random(170, 330))
      };
    });
  }

  function burst() {
    for (const b of bodies) {
      const angle = Math.atan2(b.y - canvas.height / 2, b.x - canvas.width / 2);
      b.vx += Math.cos(angle) * random(0.3, 1.8);
      b.vy += Math.sin(angle) * random(0.3, 1.8);
    }
  }

  function updateLabels() {
    countValue.textContent = `${countInput.value} particles`;
    gravityValue.textContent = `${(Number(gravityInput.value) / 100).toFixed(2)} G`;
    dampingValue.textContent = `${(Number(dampingInput.value) / 1000).toFixed(3)} damp`;
  }

  function drawBackdrop() {
    if (!trailOn) {
      ctx.fillStyle = "rgba(7, 11, 19, 1)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return;
    }
    ctx.fillStyle = "rgba(7, 11, 19, 0.18)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function tick() {
    const now = performance.now();
    const dt = Math.min((now - lastTick) / 16.67, 2.2);
    lastTick = now;
    frame += 1;

    const gravity = Number(gravityInput.value) / 100;
    const damping = Number(dampingInput.value) / 1000;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    drawBackdrop();

    let totalSpeed = 0;
    let kinetic = 0;

    for (const b of bodies) {
      const dx = centerX - b.x;
      const dy = centerY - b.y;
      const d2 = dx * dx + dy * dy + 40;
      const d = Math.sqrt(d2);
      const pull = gravity * b.m / d2;
      b.vx += (dx / d) * pull * dt;
      b.vy += (dy / d) * pull * dt;

      if (pointer.active) {
        const px = pointer.x - b.x;
        const py = pointer.y - b.y;
        const pd2 = px * px + py * py + 25;
        const pd = Math.sqrt(pd2);
        const sign = pointer.repel ? -1 : 1;
        const pointerForce = sign * gravity * 3.8 / pd2;
        b.vx += (px / pd) * pointerForce * dt;
        b.vy += (py / pd) * pointerForce * dt;
      }

      b.vx *= damping;
      b.vy *= damping;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x < 0 || b.x > canvas.width) b.vx *= -0.85;
      if (b.y < 0 || b.y > canvas.height) b.vy *= -0.85;
      b.x = Math.max(0, Math.min(canvas.width, b.x));
      b.y = Math.max(0, Math.min(canvas.height, b.y));

      totalSpeed += Math.hypot(b.vx, b.vy);
      kinetic += 0.5 * b.m * (b.vx * b.vx + b.vy * b.vy);

      const radius = 1 + b.m * 1.3;
      ctx.beginPath();
      ctx.fillStyle = `hsla(${b.hue} 95% 70% / 0.78)`;
      ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    const avgSpeed = bodies.length ? totalSpeed / bodies.length : 0;
    const fps = Math.round(1000 / Math.max(1, now - (now - dt * 16.67)));

    if (frame % 3 === 0) {
      statsEl.innerHTML = [
        metric("Particles", bodies.length),
        metric("Avg speed", avgSpeed.toFixed(2)),
        metric("Kinetic", kinetic.toFixed(1)),
        metric("Mode", pointer.active ? (pointer.repel ? "Repel" : "Attract") : "Orbit"),
        metric("Trail", trailOn ? "On" : "Off"),
        metric("Frame", frame)
      ].join("");
    }

    requestAnimationFrame(tick);
  }

  function metric(name, value) {
    return `<div class="stat"><span>${name}</span><strong>${value}</strong></div>`;
  }

  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    pointer.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    pointer.active = true;
  });
  canvas.addEventListener("mouseleave", () => {
    pointer.active = false;
  });
  canvas.addEventListener("mousedown", () => {
    pointer.repel = true;
    pointer.active = true;
  });
  window.addEventListener("mouseup", () => {
    pointer.repel = false;
  });

  document.getElementById("reseed").addEventListener("click", () => {
    reseed();
    if (!trailOn) {
      ctx.fillStyle = "#050b14";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  });

  document.getElementById("burst").addEventListener("click", burst);

  document.getElementById("toggleTrail").addEventListener("click", (e) => {
    trailOn = !trailOn;
    e.target.textContent = `Trail: ${trailOn ? "On" : "Off"}`;
    if (!trailOn) {
      ctx.fillStyle = "#050b14";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  });

  countInput.addEventListener("input", updateLabels);
  gravityInput.addEventListener("input", updateLabels);
  dampingInput.addEventListener("input", updateLabels);
  countInput.addEventListener("change", reseed);

  updateLabels();
  reseed();
  ctx.fillStyle = "#050b14";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  requestAnimationFrame(tick);
})();
