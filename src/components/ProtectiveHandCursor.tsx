
"use client";

import { useEffect, useRef } from "react";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  angle: number;
  orbit: number;
  speed: number;
  phase: number;
};

type Target = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export default function ProtectiveHandCursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const media = window.matchMedia(
      "(pointer: coarse), (prefers-reduced-motion: reduce)"
    );

    if (media.matches) return;

    const ctx = canvas.getContext("2d", {
      alpha: true,
    });

    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    ctx.scale(dpr, dpr);

    const PARTICLE_COUNT = 230;

    const mouse = {
      x: width / 2,
      y: height / 2,
      lastX: width / 2,
      lastY: height / 2,
      active: false,
      moving: false,
      lastMove: 0,
    };

    const smoothMouse = {
      x: mouse.x,
      y: mouse.y,
    };

    let target: Target | null = null;
    let animationFrame = 0;
    let disposed = false;

    const particles: Particle[] = [];

    const random = (min: number, max: number) =>
      Math.random() * (max - min) + min;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const angle = random(0, Math.PI * 2);
      const distance = random(15, 180);

      particles.push({
        x: mouse.x + Math.cos(angle) * distance,
        y: mouse.y + Math.sin(angle) * distance,
        vx: 0,
        vy: 0,
        size: random(0.8, 2.6),
        alpha: random(0.35, 0.95),
        angle: random(0, Math.PI * 2),
        orbit: random(15, 125),
        speed: random(0.008, 0.035),
        phase: random(0, Math.PI * 2),
      });
    }

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas!.width = width * dpr;
      canvas!.height = height * dpr;
      canvas!.style.width = `${width}px`;
      canvas!.style.height = `${height}px`;

      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function getInteractiveTarget(
      element: EventTarget | null
    ): Target | null {
      if (!(element instanceof HTMLElement)) return null;

      const button = element.closest(
        "a, button, input, select, textarea, [role='button'], [data-cursor-protect]"
      ) as HTMLElement | null;

      if (!button) return null;

      const rect = button.getBoundingClientRect();

      return {
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height,
      };
    }

    function pointerMove(event: PointerEvent) {
      mouse.lastX = mouse.x;
      mouse.lastY = mouse.y;

      mouse.x = event.clientX;
      mouse.y = event.clientY;
      mouse.active = true;
      mouse.moving = true;
      mouse.lastMove = performance.now();

      target = getInteractiveTarget(event.target);
    }

    function pointerLeave() {
      mouse.active = false;
      target = null;
    }

    window.addEventListener("pointermove", pointerMove);
    document.addEventListener("pointerleave", pointerLeave);
    window.addEventListener("resize", resize);

    function getButtonPoint(
      index: number,
      total: number,
      rect: Target,
      time: number
    ) {
      const angle =
        (index / total) * Math.PI * 2 +
        time * 0.00035;

      const padding = 24 + Math.sin(time * 0.003 + index) * 5;

      const halfW = rect.width / 2 + padding;
      const halfH = rect.height / 2 + padding;

      // Elliptical perimeter around the button.
      const x = rect.x + rect.width / 2 + Math.cos(angle) * halfW;
      const y = rect.y + rect.height / 2 + Math.sin(angle) * halfH;

      return { x, y };
    }

    function drawGlow(
      x: number,
      y: number,
      radius: number,
      color: string,
      alpha: number
    ) {
      const gradient = ctx!.createRadialGradient(
        x,
        y,
        0,
        x,
        y,
        radius
      );

      gradient.addColorStop(0, color);
      gradient.addColorStop(1, "rgba(255, 180, 60, 0)");

      ctx!.globalAlpha = alpha;
      ctx!.fillStyle = gradient;
      ctx!.beginPath();
      ctx!.arc(x, y, radius, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.globalAlpha = 1;
    }

    function drawParticle(
      particle: Particle,
      time: number
    ) {
      const shimmer =
        0.65 + Math.sin(time * 0.004 + particle.phase) * 0.3;

      const alpha = particle.alpha * shimmer;

      // Soft outer glow.
      ctx!.save();
      ctx!.globalAlpha = alpha * 0.5;
      ctx!.shadowBlur = 15;
      ctx!.shadowColor = "#ffc15a";

      ctx!.fillStyle = "#ffcf79";
      ctx!.beginPath();
      ctx!.arc(
        particle.x,
        particle.y,
        particle.size * 1.8,
        0,
        Math.PI * 2
      );
      ctx!.fill();

      // Bright particle center.
      ctx!.globalAlpha = alpha;
      ctx!.shadowBlur = 5;
      ctx!.fillStyle =
        particle.size > 1.8 ? "#fff1ca" : "#ffbd52";

      ctx!.beginPath();
      ctx!.arc(
        particle.x,
        particle.y,
        particle.size,
        0,
        Math.PI * 2
      );
      ctx!.fill();

      ctx!.restore();
    }

    function drawEnergyStreaks(time: number) {
      const dx = mouse.x - mouse.lastX;
      const dy = mouse.y - mouse.lastY;
      const speed = Math.hypot(dx, dy);

      if (speed < 1.5 || !mouse.active || target) return;

      const count = Math.min(7, Math.floor(speed / 5));

      for (let i = 0; i < count; i++) {
        const x = smoothMouse.x - dx * (i * 0.09);
        const y = smoothMouse.y - dy * (i * 0.09);

        const gradient = ctx!.createRadialGradient(
          x,
          y,
          0,
          x,
          y,
          22
        );

        gradient.addColorStop(0, "rgba(255, 225, 165, 0.5)");
        gradient.addColorStop(1, "rgba(255, 170, 50, 0)");

        ctx!.fillStyle = gradient;
        ctx!.beginPath();
        ctx!.arc(x, y, 22, 0, Math.PI * 2);
        ctx!.fill();
      }
    }

    function drawVortex(time: number) {
      if (!mouse.active || target) return;

      const idle = performance.now() - mouse.lastMove > 250;

      if (!idle) return;

      const radius = 23 + Math.sin(time * 0.003) * 5;

      ctx!.save();
      ctx!.translate(smoothMouse.x, smoothMouse.y);
      ctx!.rotate(time * 0.0005);

      for (let i = 0; i < 3; i++) {
        ctx!.beginPath();
        ctx!.ellipse(
          0,
          0,
          radius + i * 13,
          radius * 0.65 + i * 9,
          i * 0.7,
          0.2,
          Math.PI * 1.75
        );

        ctx!.strokeStyle =
          `rgba(255, 193, 91, ${0.2 - i * 0.045})`;

        ctx!.lineWidth = 1.1;
        ctx!.shadowBlur = 13;
        ctx!.shadowColor = "#ffb946";
        ctx!.stroke();
      }

      ctx!.restore();
    }

    function drawButtonAura(time: number) {
      if (!target) return;

      const padding = 19;
      const pulse = Math.sin(time * 0.004) * 4;

      const x = target.x - padding;
      const y = target.y - padding;
      const w = target.width + padding * 2;
      const h = target.height + padding * 2;

      ctx!.save();

      ctx!.lineWidth = 1.3;
      ctx!.shadowBlur = 18;
      ctx!.shadowColor = "#ffbd58";

      ctx!.strokeStyle = "rgba(255, 204, 117, 0.55)";
      ctx!.beginPath();
      ctx!.roundRect(
        x - pulse / 2,
        y - pulse / 2,
        w + pulse,
        h + pulse,
        18
      );
      ctx!.stroke();

      ctx!.restore();
    }

    function animate(time: number) {
      if (disposed) return;

      animationFrame = requestAnimationFrame(animate);

      ctx!.clearRect(0, 0, width, height);

      const idle = performance.now() - mouse.lastMove > 250;

      mouse.moving = !idle;

      smoothMouse.x += (mouse.x - smoothMouse.x) * 0.2;
      smoothMouse.y += (mouse.y - smoothMouse.y) * 0.2;

      drawEnergyStreaks(time);
      drawVortex(time);
      drawButtonAura(time);

      const speed = Math.hypot(
        mouse.x - mouse.lastX,
        mouse.y - mouse.lastY
      );

      // Smooth flowing swarm.
      particles.forEach((particle, index) => {
        particle.angle += particle.speed;

        let destinationX = smoothMouse.x;
        let destinationY = smoothMouse.y;

        if (target) {
          const point = getButtonPoint(
            index,
            PARTICLE_COUNT,
            target,
            time
          );

          destinationX = point.x;
          destinationY = point.y;
        } else {
          const flowAngle =
            particle.angle +
            Math.sin(time * 0.001 + particle.phase) * 0.8;

          const idleRadius = idle
            ? particle.orbit * 0.45
            : particle.orbit;

          const swirlX = Math.cos(flowAngle) * idleRadius;
          const swirlY = Math.sin(flowAngle) * idleRadius;

          const trailFactor = Math.min(speed / 20, 2.2);

          destinationX += swirlX - trailFactor * 15;
          destinationY += swirlY;
        }

        const dx = destinationX - particle.x;
        const dy = destinationY - particle.y;

        const distance = Math.max(Math.hypot(dx, dy), 0.001);

        // Liquid attraction.
        const attraction = target ? 0.075 : 0.045;

        particle.vx += dx * attraction;
        particle.vy += dy * attraction;

        // Rotational force creates flowing eddies.
        const curlStrength = target ? 0.012 : 0.028;

        particle.vx += (-dy / distance) * curlStrength * distance * 0.15;
        particle.vy += (dx / distance) * curlStrength * distance * 0.15;

        // Organic turbulence.
        particle.vx +=
          Math.sin(time * 0.0015 + particle.phase) * 0.035;

        particle.vy +=
          Math.cos(time * 0.0012 + particle.phase) * 0.035;

        // Drag.
        particle.vx *= 0.88;
        particle.vy *= 0.88;

        // Velocity limit.
        const maxSpeed = target ? 13 : 15;
        const velocity = Math.hypot(particle.vx, particle.vy);

        if (velocity > maxSpeed) {
          particle.vx = (particle.vx / velocity) * maxSpeed;
          particle.vy = (particle.vy / velocity) * maxSpeed;
        }

        particle.x += particle.vx;
        particle.y += particle.vy;

        drawParticle(particle, time);
      });

      // Bright central energy point.
      if (mouse.active) {
        drawGlow(
          smoothMouse.x,
          smoothMouse.y,
          target ? 36 : 26,
          "rgba(255, 190, 80, 0.32)",
          0.7
        );
      }
    }

    animationFrame = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(animationFrame);

      window.removeEventListener("pointermove", pointerMove);
      document.removeEventListener("pointerleave", pointerLeave);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="swarm-cursor-canvas"
        aria-hidden="true"
      />

      <style jsx global>{`
        .swarm-cursor-canvas {
          position: fixed;
          inset: 0;
          width: 100%;
          height: 100%;
          z-index: 99990;
          pointer-events: none;
          background: transparent;
        }

        @media (pointer: fine) {
          html,
          body,
          a,
          button,
          input,
          textarea,
          select,
          [role="button"] {
            cursor: none !important;
          }
        }

        @media (pointer: coarse), (prefers-reduced-motion: reduce) {
          .swarm-cursor-canvas {
            display: none !important;
          }
        }
      `}</style>
    </>
  );
}
