// Exact crossfaded lengths before MP3 framing, in seconds.
const lengths = {
  music: 50,
  motor: 4.6,
  train: 6.82,
  deep: 5.75,
  palms: 5.75,
  surf: 7.29,
  fountain: 4.05,
};
export function loopRegion(name, duration) {
  const length = lengths[name];
  // WebKit on Apple platforms can retain the 576 encoder priming samples.
  // Other decoders already strip both ends. Never trim those twice.
  const start = Math.min(
    Math.max(0, duration - length),
    576 / (name === "music" ? 32000 : 24000),
  );
  return [start, Math.min(duration, start + length)];
}

// One context for the whole visit. Decode mono clips only when first needed.
export function resortSound(button) {
  let ctx,
    master,
    tone,
    muted = false,
    hidden = document.hidden;
  const buffers = new Map(),
    loops = new Map(),
    recent = new Map();
  try {
    muted = localStorage.getItem("regis-muted") === "1";
  } catch {}

  function load(name) {
    if (!buffers.has(name)) {
      const clip = fetch(new URL("./audio/" + name + ".mp3", import.meta.url))
        .then((r) => {
          if (!r.ok) throw Error(r.status);
          return r.arrayBuffer();
        })
        .then((bytes) => ctx.decodeAudioData(bytes))
        .catch(() => {
          // Avoid a network retry every frame on an incomplete offline install.
          setTimeout(() => {
            buffers.delete(name);
            if (!loops.get(name)?.node) loops.delete(name);
          }, 30000);
          return null;
        });
      buffers.set(name, clip);
    }
    return buffers.get(name);
  }

  function unlock() {
    if (muted || hidden) return;
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio();
      master = ctx.createGain();
      master.connect(ctx.destination);
      tone = ctx.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.value = 16000;
      tone.Q.value = -3;
      tone.connect(master);
      load("music");
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }
  for (const event of ["pointerdown", "touchend", "keydown", "click"])
    document.addEventListener(event, unlock, true);

  function visibility() {
    hidden = document.hidden;
    if (hidden) ctx?.suspend().catch(() => {});
    else if (ctx) unlock();
  }
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("pageshow", visibility);
  window.addEventListener("pagehide", () => {
    hidden = true;
    ctx?.suspend().catch(() => {});
  });
  function icon() {
    button.setAttribute("aria-label", muted ? "开启声音" : "静音");
    button
      .querySelector("#waves")
      .setAttribute(
        "d",
        muted ? "M16 9l6 6m0-6l-6 6" : "M16 8q4 4 0 8m3-11q7 7 0 14",
      );
  }
  icon();
  button.onclick = () => {
    muted = !muted;
    icon();
    try {
      localStorage.setItem("regis-muted", muted ? "1" : "0");
    } catch {}
    if (!muted) unlock();
    if (ctx) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.01);
  };

  function voice(buffer, volume, rate, loopName) {
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = buffer;
    source.loop = !!loopName;
    if (loopName)
      [source.loopStart, source.loopEnd] = loopRegion(
        loopName,
        buffer.duration,
      );
    source.playbackRate.value = rate;
    gain.gain.value = volume;
    source.connect(gain).connect(loopName === "music" ? tone : master);
    source.start();
    return { source, gain };
  }
  async function play(name, volume = 0.44, rate = 1) {
    if (!ctx || muted || hidden) return;
    const start = performance.now();
    if (start - (recent.get(name) ?? -1000) < 125) return;
    recent.set(name, start);
    const buffer = await load(name);
    if (buffer && !muted && !hidden && performance.now() - start < 550)
      voice(buffer, volume, rate);
  }
  function beep(freq = 570) {
    if (!ctx || muted || hidden) return;
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.035, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(gain).connect(master);
    osc.start();
    osc.stop(t + 0.17);
  }

  function layer(name, volume, rate = 1) {
    let slot = loops.get(name);
    if (!slot) {
      slot = {};
      loops.set(name, slot);
      load(name).then((buffer) => {
        if (loops.get(name) !== slot) return;
        if (!buffer) return;
        slot.node = voice(buffer, 0, slot.rate, name);
        slot.node.gain.gain.setTargetAtTime(slot.volume, ctx.currentTime, 0.12);
      });
    }
    slot.keep = true;
    if (slot.node && slot.volume !== volume)
      slot.node.gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.12);
    if (slot.node && slot.rate !== rate)
      slot.node.source.playbackRate.setTargetAtTime(
        rate,
        ctx.currentTime,
        0.095,
      );
    slot.volume = volume;
    slot.rate = rate;
  }
  let underwater = false,
    nextMix = 0;
  function mix({
    paused,
    diving,
    boating,
    ashore,
    ride,
    fast,
    speed,
    pos,
    fountain,
  }) {
    if (!ctx || hidden || ctx.currentTime < nextMix) return;
    const now = ctx.currentTime;
    nextMix = now + 0.075;
    if (underwater !== diving) {
      underwater = diving;
      tone.frequency.setTargetAtTime(diving ? 950 : 16000, now, 0.16);
    }
    if (!muted) {
      layer("music", paused ? 0.18 : diving ? 0.16 : ride ? 0.21 : 0.29);
      if (!paused) {
        if (diving) layer("deep", 0.34);
        else if (boating || ashore) {
          layer("surf", ashore ? 0.24 : 0.18);
          if (ashore) layer("palms", 0.14);
        } else if (ride === "kart") {
          const rpm = Math.min(1, speed / 14);
          layer("motor", 0.19 + rpm * 0.2, 0.76 + rpm * 0.96);
        } else if (ride === "train") layer("train", 0.28, fast ? 1.22 : 0.89);
        else {
          const coast = Math.min(1, Math.max(0, (-pos.z - 8) / 12));
          if (coast) layer("surf", 0.31 * coast);
          if (coast < 1) layer("palms", 0.095 * (1 - coast));
          const near = 1 - Math.hypot(pos.x - 32, pos.z - 14.2) / 10;
          if (near > 0) layer("fountain", near * (fountain ? 0.48 : 0.2));
        }
      }
    }
    for (const [name, slot] of loops) {
      if (slot.keep) slot.keep = false;
      else {
        loops.delete(name);
        slot.node?.gain.gain.setTargetAtTime(0, now, 0.055);
        slot.node?.source.stop(now + 0.3);
      }
    }
  }
  return { play, beep, mix };
}
