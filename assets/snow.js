(function () {
  const canvas = document.getElementById('snow-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let flakes = [];
  let wind = 0;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', (e) => {
    wind = ((e.clientX / Math.max(window.innerWidth, 1)) - 0.5) * 0.9;
  });

  function makeFlake(randomY) {
    return {
      x: Math.random() * canvas.width,
      y: randomY ? Math.random() * canvas.height : -10,
      r: Math.random() * 2.4 + 1.0,
      sy: Math.random() * 0.8 + 0.35,
      sway: Math.random() * Math.PI * 2,
      swaySpd: Math.random() * 0.015 + 0.006,
      alpha: Math.random() * 0.35 + 0.25
    };
  }

  for (let i = 0; i < 65; i++) flakes.push(makeFlake(true));

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.sway += f.swaySpd;
      f.y += f.sy;
      f.x += Math.sin(f.sway) * 0.35 + wind;
      if (f.y > canvas.height + 10) flakes[i] = makeFlake(false);
      if (f.x > canvas.width + 10) f.x = -10;
      if (f.x < -10) f.x = canvas.width + 10;

      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(116, 169, 232, ${f.alpha})`;
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }
  draw();
})();
