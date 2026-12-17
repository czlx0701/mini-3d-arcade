const shells = [
  { x: .19, y: .22, delay: .04, flight: .34, size: .174, color: '#d93e85', core: '#ffd9f1' },
  { x: .82, y: .20, delay: .21, flight: .37, size: .166, color: '#4269e4', core: '#e0eaff' },
  { x: .19, y: .70, delay: .44, flight: .35, size: .139, color: '#8c45d3', core: '#f0dbff' },
  { x: .82, y: .72, delay: .68, flight: .37, size: .149, color: '#e28b16', core: '#fff4b9' },
  { x: .51, y: .13, delay: .87, flight: .33, size: .128, color: '#159c8d', core: '#c9fff3' },
];
const burstTime = 1.10;

function stroke(context, x1, y1, x2, y2, color, width) {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(x1, y1);
  context.lineTo(x2, y2);
  context.stroke();
}

function launch(context, shell, x, y, radius, progress, pixel) {
  const altitude = radius * 1.38;
  const drift = radius * (shell.x - .5) * .52;
  const cometX = x + drift * (1 - progress);
  const cometY = y + altitude * (1 - progress) ** 1.18;
  const trail = Math.max(0, progress - .25);
  const trailX = x + drift * (1 - trail);
  const trailY = y + altitude * (1 - trail) ** 1.18;
  context.globalAlpha = .75;
  stroke(context, trailX, trailY, cometX, cometY, shell.color, 2.8 * pixel);
  context.globalAlpha = 1;
  stroke(context, (trailX + cometX) / 2, (trailY + cometY) / 2, cometX, cometY, shell.core, 1.55 * pixel);
  context.fillStyle = shell.color;
  context.beginPath();
  context.arc(cometX, cometY, 2.1 * pixel, 0, Math.PI * 2);
  context.fill();
}

function bloom(context, shell, x, y, radius, progress, pixel) {
  const spread = t => t * (1.92 - .92 * t);
  if (progress < .32) {
    const glowRadius = radius * (.11 + progress * 1.25);
    const glow = context.createRadialGradient(x, y, 0, x, y, glowRadius);
    glow.addColorStop(0, shell.core);
    glow.addColorStop(.32, `${shell.color}70`);
    glow.addColorStop(1, `${shell.color}00`);
    context.globalAlpha = .82 * (1 - progress / .32);
    context.fillStyle = glow;
    context.fillRect(x - glowRadius, y - glowRadius, 2 * glowRadius, 2 * glowRadius);
    context.strokeStyle = shell.color;
    context.globalAlpha *= .45;
    context.lineWidth = pixel;
    context.beginPath();
    context.arc(x, y, radius * (.10 + progress * 1.46), 0, Math.PI * 2);
    context.stroke();
  }
  shell.sparks.forEach((spark, index) => {
    const tailTime = Math.max(0, progress - spark.trail);
    const reach = radius * spark.reach;
    const headDist = reach * spread(progress);
    const tailDist = reach * spread(tailTime);
    const fall = radius * .44;
    const endX = x + spark.x * headDist;
    const endY = y + spark.y * headDist + fall * progress ** 2;
    const startX = x + spark.x * tailDist;
    const startY = y + spark.y * tailDist + fall * tailTime ** 2;
    const fade = (1 - progress) ** 1.28;
    context.globalAlpha = Math.min(1, progress * 24) * fade;
    stroke(context, startX, startY, endX, endY, shell.color, spark.width * pixel);
    const coreX = (startX + endX * 2) / 3;
    const coreY = (startY + endY * 2) / 3;
    stroke(context, coreX, coreY, endX, endY, shell.core, .9 * pixel);
    if (index % 4 === 0 && progress > .2) {
      const twinkle = .4 + .6 * Math.sin((progress + spark.reach) * 18) ** 2;
      const ray = 3.1 * pixel * fade * twinkle;
      stroke(context, endX - ray, endY, endX + ray, endY, shell.color, pixel);
      stroke(context, endX, endY - ray, endX, endY + ray, shell.core, pixel);
    }
  });
}

export class VictoryFireworks {
  constructor(stage) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'fireworks';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.context = this.canvas.getContext('2d');
    if (this.context) stage.append(this.canvas);
    this.width = this.height = 0;
    this.bursts = [];
  }

  resize() {
    if (!this.context) return;
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * ratio);
    this.canvas.height = Math.round(this.height * ratio);
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.context.lineCap = 'round';
  }

  start() {
    if (!this.context) return;
    this.bursts = shells.map(shell => ({
      ...shell,
      sparks: Array.from({ length: 23 }, (_, index) => {
        const angle = 2 * Math.PI * (index + Math.random() * .65) / 23;
        return { x: Math.cos(angle), y: Math.sin(angle), reach: .63 + Math.random() * .40, trail: .10 + Math.random() * .10, width: 1.6 + Math.random() * 1.15 };
      }),
    }));
  }

  stop() {
    if (!this.bursts.length) return;
    this.bursts = [];
    this.context.clearRect(0, 0, this.width, this.height);
  }

  draw(elapsed, reduced) {
    if (!this.bursts.length) return;
    const last = this.bursts.at(-1);
    if (reduced || elapsed >= last.delay + last.flight + burstTime) {
      this.stop();
      return;
    }
    const { context, width, height } = this;
    context.clearRect(0, 0, width, height);
    const pixel = Math.max(.8, Math.min(1.55, width / 395));
    for (const shell of this.bursts) {
      const age = elapsed - shell.delay;
      if (age <= 0 || age >= shell.flight + burstTime) continue;
      const x = width * shell.x;
      const y = height * shell.y;
      const radius = Math.min(width, height) * shell.size;
      if (age < shell.flight) launch(context, shell, x, y, radius, age / shell.flight, pixel);
      else bloom(context, shell, x, y, radius, (age - shell.flight) / burstTime, pixel);
    }
    context.globalAlpha = 1;
  }
}
