"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Rotate3d } from "lucide-react";

/**
 * The hero centrepiece: the SuperClient logo, sampled from /logo.png into a
 * voxel grid, extruded and rendered as a cloud of glowing ASCII characters on
 * a 2D canvas. Drag with a mouse or finger to spin it, or use the arrow keys.
 * When left alone it sways gently. No WebGL or 3D library required.
 */

const GRID_W = 46;
const GRID_H = 25;
const GRID_D = 6;

const LEVELS = 12;
const SPRITE = 56;
const GLYPHS = [".", ":", ":", "+", "+", "=", "#", "#", "%", "%", "@", "@"];

const BLUE_DARK = [24, 56, 212] as const;
const BLUE_LIGHT = [100, 214, 255] as const;
const RED_DARK = [130, 8, 30] as const;
const RED_LIGHT = [255, 86, 112] as const;

const CAM_DIST = 86;
const YAW_LIMIT = 1.05;
const PITCH_LIMIT = 0.72;
const LIGHT_X = -0.42;
const LIGHT_Y = 0.74;
const LIGHT_Z = 0.6;

// Normal ids: 0 +X, 1 -X, 2 +Y (up), 3 -Y, 4 +Z (front), 5 -Z (back)
const NORMALS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

type Face = {
  x: number;
  y: number;
  z: number;
  normal: number;
  hue: 0 | 1;
  tone: number;
};

type Dust = {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
  color: readonly [number, number, number];
  plus: boolean;
};

function clamp(value: number, min: number, max: number) {
  return value < min ? min : value > max ? max : value;
}

function mix(a: readonly number[], b: readonly number[], t: number) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ] as const;
}

function makeRng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shortestAngle(from: number, to: number) {
  const full = Math.PI * 2;
  let delta = (to - from) % full;
  if (delta > Math.PI) delta -= full;
  if (delta < -Math.PI) delta += full;
  return delta;
}

async function loadLogo(src: string) {
  const img = new window.Image();
  img.decoding = "async";
  img.src = src;
  try {
    await img.decode();
  } catch {
    await new Promise<void>((resolve, reject) => {
      if (img.complete && img.naturalWidth > 0) {
        resolve();
        return;
      }
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not load logo image"));
    });
  }
  return img;
}

function buildAtlas() {
  const atlas: HTMLCanvasElement[][] = [];
  const font = `700 ${Math.round(SPRITE * 0.76)}px "JetBrains Mono Variable", ui-monospace, SFMono-Regular, Consolas, monospace`;

  for (let hue = 0; hue < 2; hue++) {
    const row: HTMLCanvasElement[] = [];
    const dark = hue === 0 ? BLUE_DARK : RED_DARK;
    const light = hue === 0 ? BLUE_LIGHT : RED_LIGHT;

    for (let level = 0; level < LEVELS; level++) {
      const t = Math.pow(level / (LEVELS - 1), 0.82);
      const [r, g, b] = mix(dark, light, t);
      const sprite = document.createElement("canvas");
      sprite.width = SPRITE;
      sprite.height = SPRITE;
      const sctx = sprite.getContext("2d");
      if (!sctx) throw new Error("2D canvas unavailable");
      sctx.font = font;
      sctx.textAlign = "center";
      sctx.textBaseline = "middle";
      sctx.fillStyle = `rgb(${r} ${g} ${b})`;
      sctx.fillText(GLYPHS[level], SPRITE / 2, SPRITE / 2 + 1);
      row.push(sprite);
    }

    atlas.push(row);
  }

  return atlas;
}

function buildModel(img: HTMLImageElement) {
  const sample = document.createElement("canvas");
  sample.width = GRID_W;
  sample.height = GRID_H;
  const sctx = sample.getContext("2d", { willReadFrequently: true });
  if (!sctx) throw new Error("2D canvas unavailable");
  sctx.imageSmoothingEnabled = false;
  sctx.drawImage(img, 0, 0, GRID_W, GRID_H);
  const { data } = sctx.getImageData(0, 0, GRID_W, GRID_H);

  // 0 = empty, 1 = blue (S), 2 = red (C)
  const cells = new Uint8Array(GRID_W * GRID_H);
  const tones = new Float32Array(GRID_W * GRID_H);

  for (let row = 0; row < GRID_H; row++) {
    for (let col = 0; col < GRID_W; col++) {
      const i = (row * GRID_W + col) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a <= 180) continue;

      let kind: 0 | 1 | 2 = 0;
      if (r > 140 && r > b * 1.45) kind = 2;
      else if (b > 110 && b > r * 1.35) kind = 1;
      if (!kind) continue;

      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const tone = kind === 1 ? (lum - 0.16) / 0.4 : (lum - 0.15) / 0.34;
      cells[row * GRID_W + col] = kind;
      tones[row * GRID_W + col] = clamp(tone, 0, 1);
    }
  }

  const cellAt = (col: number, row: number) =>
    col < 0 || col >= GRID_W || row < 0 || row >= GRID_H ? 0 : cells[row * GRID_W + col];

  const faces: Face[] = [];

  for (let row = 0; row < GRID_H; row++) {
    for (let col = 0; col < GRID_W; col++) {
      const kind = cells[row * GRID_W + col];
      if (!kind) continue;

      const hue: 0 | 1 = kind === 1 ? 0 : 1;
      const tone = tones[row * GRID_W + col];
      const x = col - (GRID_W - 1) / 2;
      const y = (GRID_H - 1) / 2 - row;

      for (let layer = 0; layer < GRID_D; layer++) {
        const z = layer - (GRID_D - 1) / 2;

        if (layer === GRID_D - 1) faces.push({ x, y, z: z + 0.52, normal: 4, hue, tone });
        if (layer === 0) faces.push({ x, y, z: z - 0.52, normal: 5, hue, tone });
        if (!cellAt(col - 1, row)) faces.push({ x: x - 0.52, y, z, normal: 1, hue, tone });
        if (!cellAt(col + 1, row)) faces.push({ x: x + 0.52, y, z, normal: 0, hue, tone });
        if (!cellAt(col, row - 1)) faces.push({ x, y: y + 0.52, z, normal: 2, hue, tone });
        if (!cellAt(col, row + 1)) faces.push({ x, y: y - 0.52, z, normal: 3, hue, tone });
      }
    }
  }

  return faces;
}

function buildDust(): Dust[] {
  const rng = makeRng(0x5c1e17);
  const palette: ReadonlyArray<readonly [number, number, number]> = [
    [79, 195, 247],
    [120, 170, 255],
    [255, 86, 116],
    [232, 244, 255],
  ];
  const dust: Dust[] = [];

  for (let i = 0; i < 34; i++) {
    dust.push({
      x: rng(),
      y: rng(),
      size: 1.1 + rng() * 1.9,
      speed: 0.008 + rng() * 0.022,
      drift: 0.4 + rng() * 1.1,
      phase: rng() * Math.PI * 2,
      alpha: 0.16 + rng() * 0.34,
      color: palette[Math.floor(rng() * palette.length)],
      plus: rng() > 0.68,
    });
  }

  return dust;
}

export function HeroLogo3D() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    const cleanups: Array<() => void> = [];

    const start = async () => {
      let img: HTMLImageElement;
      try {
        [img] = await Promise.all([loadLogo("/logo.png"), document.fonts?.ready.catch(() => undefined)]);
      } catch (error) {
        console.warn("Hero logo: falling back to the flat image", error);
        return;
      }
      if (disposed) return;

      let faces: Face[];
      let atlas: HTMLCanvasElement[][];
      try {
        faces = buildModel(img);
        atlas = buildAtlas();
      } catch (error) {
        console.warn("Hero logo: falling back to the flat image", error);
        return;
      }
      if (disposed || faces.length === 0) return;

      const dust = buildDust();
      const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      let reduced = reducedQuery.matches;

      // ---- mutable render state -------------------------------------------
      let cssW = 0;
      let cssH = 0;
      let dpr = 1;
      let inView = true;
      let raf = 0;
      let lastFrame = performance.now();
      let lastInteract = -1e9;
      let dragging = false;
      let lastX = 0;
      let lastY = 0;
      let lastMove = 0;
      let yaw = -0.34;
      let pitch = 0.11;
      let velYaw = 0;
      let velPitch = 0;
      let visible: Array<{ face: Face; sx: number; sy: number; rz: number; persp: number }> = [];
      const normalLight = new Float32Array(6);
      const startTime = performance.now();

      const draw = (now: number) => {
        if (cssW < 2 || cssH < 2) return;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, cssW, cssH);

        const t = (now - startTime) / 1000;
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const cosP = Math.cos(pitch);
        const sinP = Math.sin(pitch);
        const unit = Math.min(cssW / 50, cssH / 33);
        const cx = cssW / 2;
        const cy = cssH * 0.48;

        // ambient pixel dust behind the logo
        if (!reduced) {
          const mono = `${Math.max(10, cssW * 0.024)}px "JetBrains Mono Variable", ui-monospace, monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.font = mono;
          for (const d of dust) {
            const wrap = (value: number) => ((value % 1) + 1) % 1;
            const px = wrap(d.x + Math.sin(t * d.drift + d.phase) * 0.018) * cssW;
            const py = wrap(d.y - t * d.speed) * cssH;
            const [r, g, b] = d.color;
            const twinkle = 0.7 + 0.3 * Math.sin(t * (1 + d.drift) + d.phase);
            ctx.globalAlpha = d.alpha * twinkle;
            ctx.fillStyle = `rgb(${r} ${g} ${b})`;
            if (d.plus) {
              ctx.fillText("+", px, py);
            } else {
              ctx.fillRect(px - d.size / 2, py - d.size / 2, d.size, d.size);
            }
          }
          ctx.globalAlpha = 1;
        }

        // lighting for the six face normals in view space
        const lightLen = Math.hypot(LIGHT_X, LIGHT_Y, LIGHT_Z);
        for (let n = 0; n < 6; n++) {
          const [nx, ny, nz] = NORMALS[n];
          const x1 = nx * cosY + nz * sinY;
          const z1 = -nx * sinY + nz * cosY;
          const y2 = ny * cosP - z1 * sinP;
          const z2 = ny * sinP + z1 * cosP;
          normalLight[n] = Math.max(
            0,
            (x1 * LIGHT_X + y2 * LIGHT_Y + z2 * LIGHT_Z) / lightLen,
          );
        }

        visible = [];
        for (const face of faces) {
          const [nx, ny, nz] = NORMALS[face.normal];
          // cull faces pointing away from the camera
          const viewZ = ny * sinP + (-nx * sinY + nz * cosY) * cosP;
          if (viewZ <= 0.015) continue;

          const x1 = face.x * cosY + face.z * sinY;
          const z1 = -face.x * sinY + face.z * cosY;
          const y2 = face.y * cosP - z1 * sinP;
          const z2 = face.y * sinP + z1 * cosP;
          const depth = CAM_DIST - z2;
          if (depth <= 4) continue;

          const persp = CAM_DIST / depth;
          visible.push({
            face,
            sx: cx + x1 * unit * persp,
            sy: cy - y2 * unit * persp,
            rz: z2,
            persp,
          });
        }

        visible.sort((a, b) => a.rz - b.rz);

        const glyphScale = unit * 1.48;
        for (const item of visible) {
          const { face } = item;
          const illum = 0.58 + 0.64 * normalLight[face.normal];
          const toneMul = 0.8 + 0.32 * face.tone;
          const value = (illum * toneMul + 0.035 * clamp(item.rz / 3, -1, 1)) / 1.22;
          const level = clamp(Math.round(clamp(value, 0, 1) * (LEVELS - 1)), 0, LEVELS - 1);
          const size = glyphScale * item.persp;
          ctx.drawImage(atlas[face.hue][level], item.sx - size / 2, item.sy - size / 2, size, size);
        }
      };

      // ---- animation -------------------------------------------------------
      const step = (now: number, dt: number) => {
        if (dragging) return;
        const frame = dt * 60;
        yaw += velYaw * frame;
        pitch += velPitch * frame;
        velYaw *= Math.pow(0.92, frame);
        velPitch *= Math.pow(0.9, frame);
        if (Math.abs(velYaw) < 0.0004) velYaw = 0;
        if (Math.abs(velPitch) < 0.0004) velPitch = 0;

        if (yaw > YAW_LIMIT) {
          yaw = YAW_LIMIT;
          velYaw = 0;
        } else if (yaw < -YAW_LIMIT) {
          yaw = -YAW_LIMIT;
          velYaw = 0;
        }

        if (now - lastInteract > 1500) {
          const t = (now - startTime) / 1000;
          const targetYaw = -0.38 + Math.sin(t * 0.42) * 0.42;
          const targetPitch = 0.11 + Math.sin(t * 0.31) * 0.07;
          const ease = 1 - Math.exp(-dt * 2.1);
          yaw = clamp(yaw + shortestAngle(yaw, targetYaw) * ease, -YAW_LIMIT, YAW_LIMIT);
          pitch += (targetPitch - pitch) * ease;
        }

        pitch = clamp(pitch, -PITCH_LIMIT, PITCH_LIMIT);
      };

      const tick = (now: number) => {
        raf = 0;
        const dt = clamp((now - lastFrame) / 1000, 0.001, 0.05);
        lastFrame = now;
        step(now, dt);
        draw(now);
        if (!reduced && inView && !disposed) raf = requestAnimationFrame(tick);
      };

      const wake = () => {
        if (disposed || reduced || raf || !inView) return;
        lastFrame = performance.now();
        raf = requestAnimationFrame(tick);
      };

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        cssW = Math.max(1, rect.width);
        cssH = Math.max(1, rect.height);
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
        draw(performance.now());
      };

      // ---- input -----------------------------------------------------------
      const onPointerDown = (event: PointerEvent) => {
        if (event.pointerType === "mouse" && event.button !== 0) return;
        dragging = true;
        lastX = event.clientX;
        lastY = event.clientY;
        lastMove = performance.now();
        velYaw = 0;
        velPitch = 0;
        lastInteract = performance.now();
        try {
          canvas.setPointerCapture(event.pointerId);
        } catch {
          // pointer capture is best-effort
        }
        wake();
      };

      const onPointerMove = (event: PointerEvent) => {
        if (!dragging) return;
        const now = performance.now();
        const dx = event.clientX - lastX;
        const dy = event.clientY - lastY;
        lastX = event.clientX;
        lastY = event.clientY;
        const elapsed = Math.max(8, now - lastMove);
        lastMove = now;

        const dYaw = dx * 0.0085;
        const dPitch = dy * 0.0065;
        yaw = clamp(yaw + dYaw, -YAW_LIMIT, YAW_LIMIT);
        pitch = clamp(pitch + dPitch, -PITCH_LIMIT, PITCH_LIMIT);

        const scale = 16.67 / elapsed;
        velYaw = clamp(dYaw * scale, -0.22, 0.22);
        velPitch = clamp(dPitch * scale, -0.14, 0.14);
        if (yaw === YAW_LIMIT || yaw === -YAW_LIMIT) velYaw = 0;
        if (pitch === PITCH_LIMIT || pitch === -PITCH_LIMIT) velPitch = 0;
        lastInteract = now;

        if (reduced) draw(now);
      };

      const endDrag = (event: PointerEvent) => {
        if (!dragging) return;
        dragging = false;
        lastInteract = performance.now();
        try {
          canvas.releasePointerCapture(event.pointerId);
        } catch {
          // ignore if capture was already released
        }
        wake();
      };

      const onKeyDown = (event: KeyboardEvent) => {
        let dYaw = 0;
        let dPitch = 0;
        if (event.key === "ArrowLeft") dYaw = -0.18;
        else if (event.key === "ArrowRight") dYaw = 0.18;
        else if (event.key === "ArrowUp") dPitch = -0.12;
        else if (event.key === "ArrowDown") dPitch = 0.12;
        else return;

        event.preventDefault();
        yaw = clamp(yaw + dYaw, -YAW_LIMIT, YAW_LIMIT);
        pitch = clamp(pitch + dPitch, -PITCH_LIMIT, PITCH_LIMIT);
        velYaw = 0;
        velPitch = 0;
        lastInteract = performance.now();
        if (reduced) draw(performance.now());
        else wake();
      };

      const onReducedChange = (event: MediaQueryListEvent) => {
        reduced = event.matches;
        if (reduced) {
          if (raf) cancelAnimationFrame(raf);
          raf = 0;
          draw(performance.now());
        } else {
          wake();
        }
      };

      // ---- wiring ----------------------------------------------------------
      cleanups.push(() => {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
      });

      const observer = new ResizeObserver(resize);
      observer.observe(canvas);
      cleanups.push(() => observer.disconnect());

      const intersection = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView) wake();
      });
      intersection.observe(canvas);
      cleanups.push(() => intersection.disconnect());

      canvas.addEventListener("pointerdown", onPointerDown);
      canvas.addEventListener("pointermove", onPointerMove);
      canvas.addEventListener("pointerup", endDrag);
      canvas.addEventListener("pointercancel", endDrag);
      canvas.addEventListener("keydown", onKeyDown);
      reducedQuery.addEventListener("change", onReducedChange);
      cleanups.push(() => {
        canvas.removeEventListener("pointerdown", onPointerDown);
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerup", endDrag);
        canvas.removeEventListener("pointercancel", endDrag);
        canvas.removeEventListener("keydown", onKeyDown);
        reducedQuery.removeEventListener("change", onReducedChange);
      });

      resize();
      wake();
      if (disposed) return;
      setReady(true);
    };

    void start();

    return () => {
      disposed = true;
      for (const cleanup of cleanups) cleanup();
    };
  }, []);

  return (
    <div className="logo-stage">
      <Image
        src="/logo.png"
        alt=""
        width={710}
        height={383}
        priority
        sizes="(max-width: 1024px) 62vw, 420px"
        className={`logo-fallback${ready ? " is-ready" : ""}`}
      />
      <canvas
        ref={canvasRef}
        className="logo-canvas"
        tabIndex={0}
        role="img"
        aria-label="3D SuperClient logo made of glowing pixels. Drag with the mouse or use the arrow keys to rotate it."
      />
      <div className="logo-hint" aria-hidden="true">
        <Rotate3d size={13} />
        Drag to spin
      </div>
    </div>
  );
}
