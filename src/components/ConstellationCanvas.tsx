import React, { useEffect, useRef } from 'react';
import { CONSTELLATIONS } from '../data/seedNotes';
import type { ConstellationId, NoteNode } from '../types/note';

interface ConstellationCanvasProps {
  notes: NoteNode[];
  selectedId: string | null;
  activeFilter: ConstellationId | 'all';
  theme: 'dark' | 'light';
  zoomTrigger: { delta: number; seq: number } | null;
  fitTrigger: number;
  onSelectNote: (id: string | null) => void;
  onCreateAtPosition: (x: number, y: number) => void;
  onUpdatePosition: (id: string, x: number, y: number) => void;
  onZoomChange: (zoom: number) => void;
}

interface PhysicsBody {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface BgStar {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
  phase: number;
  layer: number;
  tint: string;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean, 16);
  const r = (bigint >> 16) & 255;
  const g = (bigint >> 8) & 255;
  const b = bigint & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const LIGHT_NODE_COLORS: Record<ConstellationId, string> = {
  polaris: '#18181B',
  orion: '#2563EB',
  vega: '#0284C7',
  lyra: '#7C3AED',
  antares: '#D97706',
};

export const ConstellationCanvas: React.FC<ConstellationCanvasProps> = ({
  notes,
  selectedId,
  activeFilter,
  theme,
  zoomTrigger,
  fitTrigger,
  onSelectNote,
  onCreateAtPosition,
  onUpdatePosition,
  onZoomChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Mutable simulation state kept in refs for 60fps animation without React re-renders
  const bodiesRef = useRef<Map<string, PhysicsBody>>(new Map());
  const notesRef = useRef<NoteNode[]>(notes);
  const selectedIdRef = useRef<string | null>(selectedId);
  const activeFilterRef = useRef<ConstellationId | 'all'>(activeFilter);
  const themeRef = useRef<'dark' | 'light'>(theme);
  const hoveredIdRef = useRef<string | null>(null);

  // Camera state (world -> screen: screen = world * zoom + center + offset)
  const cameraRef = useRef({
    x: 0,
    y: 0,
    zoom: 1,
    targetX: 0,
    targetY: 0,
    targetZoom: 1,
  });

  // Pointer interaction state
  const pointerRef = useRef({
    isDown: false,
    mode: 'none' as 'none' | 'pan' | 'drag-node',
    dragNodeId: null as string | null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
  });

  // Sync props to refs
  useEffect(() => {
    notesRef.current = notes;
    const bodies = bodiesRef.current;
    const currentIds = new Set(notes.map((n) => n.id));

    for (const id of bodies.keys()) {
      if (!currentIds.has(id)) {
        bodies.delete(id);
      }
    }

    notes.forEach((n, idx) => {
      if (!bodies.has(n.id)) {
        const angle = (idx / Math.max(notes.length, 1)) * Math.PI * 2;
        const radius = 160 + (idx % 3) * 70;
        bodies.set(n.id, {
          id: n.id,
          x: n.x ?? Math.cos(angle) * radius,
          y: n.y ?? Math.sin(angle) * radius,
          vx: 0,
          vy: 0,
        });
      }
    });
  }, [notes]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
    if (selectedId) {
      const body = bodiesRef.current.get(selectedId);
      if (body) {
        // Shift slightly left so the right-side glass inspector doesn't cover the focused star
        cameraRef.current.targetX = -body.x - 140 / cameraRef.current.targetZoom;
        cameraRef.current.targetY = -body.y;
      }
    }
  }, [selectedId]);

  useEffect(() => {
    activeFilterRef.current = activeFilter;
  }, [activeFilter]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    if (!zoomTrigger) return;
    const cam = cameraRef.current;
    const nextZoom = Math.min(2.6, Math.max(0.35, cam.targetZoom * zoomTrigger.delta));
    cam.targetZoom = nextZoom;
    onZoomChange(nextZoom);
  }, [zoomTrigger, onZoomChange]);

  useEffect(() => {
    if (fitTrigger === 0) return;
    cameraRef.current.targetX = 0;
    cameraRef.current.targetY = 0;
    cameraRef.current.targetZoom = 1;
    onZoomChange(1);
  }, [fitTrigger, onZoomChange]);

  // Main render & physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Generate ambient background starfield once
    const tints = ['#FFFFFF', '#E2E8F0', '#BAE6FD', '#DDD6FE', '#FDE68A'];
    const bgStars: BgStar[] = Array.from({ length: 260 }, () => ({
      x: (Math.random() - 0.5) * 3200,
      y: (Math.random() - 0.5) * 2400,
      r: Math.random() < 0.82 ? Math.random() * 1.1 + 0.35 : Math.random() * 1.7 + 1.0,
      alpha: Math.random() * 0.65 + 0.15,
      speed: Math.random() * 1.4 + 0.4,
      phase: Math.random() * Math.PI * 2,
      layer: Math.random() < 0.6 ? 0.16 : 0.34,
      tint: tints[Math.floor(Math.random() * tints.length)],
    }));

    let shootingStar: ShootingStar | null = null;
    let nextShootingTime = performance.now() + 5000;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);
    // A barra lateral muda o tamanho do mapa sem redimensionar a janela
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - lastTime) / 1000);
      lastTime = now;
      const t = now / 1000;

      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      const cam = cameraRef.current;

      // Smooth camera interpolation
      cam.x += (cam.targetX - cam.x) * 0.1;
      cam.y += (cam.targetY - cam.y) * 0.1;
      cam.zoom += (cam.targetZoom - cam.zoom) * 0.12;

      const currentNotes = notesRef.current;
      const bodies = bodiesRef.current;
      const noteMap = new Map<string, NoteNode>();
      currentNotes.forEach((n) => noteMap.set(n.id, n));

      // Compute unique undirected edges & degree count
      const edges: Array<{ a: string; b: string }> = [];
      const edgeKeys = new Set<string>();
      const degree = new Map<string, number>();

      currentNotes.forEach((n) => {
        degree.set(n.id, degree.get(n.id) ?? 0);
        n.links.forEach((targetId) => {
          if (!noteMap.has(targetId) || targetId === n.id) return;
          const key = n.id < targetId ? `${n.id}::${targetId}` : `${targetId}::${n.id}`;
          if (!edgeKeys.has(key)) {
            edgeKeys.add(key);
            edges.push({ a: n.id, b: targetId });
            degree.set(n.id, (degree.get(n.id) ?? 0) + 1);
            degree.set(targetId, (degree.get(targetId) ?? 0) + 1);
          }
        });
      });

      // Gentle force-directed constellation physics
      const bodyList = Array.from(bodies.values());

      // Repulsion between stars
      for (let i = 0; i < bodyList.length; i++) {
        for (let j = i + 1; j < bodyList.length; j++) {
          const b1 = bodyList[i];
          const b2 = bodyList[j];
          const dx = b2.x - b1.x;
          const dy = b2.y - b1.y;
          const distSq = dx * dx + dy * dy + 120;
          const dist = Math.sqrt(distSq);
          if (dist < 320) {
            const force = (1800 / distSq) * dt * 60;
            const fx = (dx / dist) * force;
            const fy = (dy / dist) * force;
            b1.vx -= fx;
            b1.vy -= fy;
            b2.vx += fx;
            b2.vy += fy;
          }
        }
      }

      // Spring attraction along constellation edges
      edges.forEach(({ a, b }) => {
        const ba = bodies.get(a);
        const bb = bodies.get(b);
        if (!ba || !bb) return;
        const dx = bb.x - ba.x;
        const dy = bb.y - ba.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const ideal = 165;
        const pull = (dist - ideal) * 0.008 * dt * 60;
        const fx = (dx / dist) * pull;
        const fy = (dy / dist) * pull;
        ba.vx += fx;
        ba.vy += fy;
        bb.vx -= fx;
        bb.vy -= fy;
      });

      // Subtle gravity toward origin + damping
      bodyList.forEach((b) => {
        if (pointerRef.current.mode === 'drag-node' && pointerRef.current.dragNodeId === b.id) {
          b.vx = 0;
          b.vy = 0;
          return;
        }
        b.vx += -b.x * 0.00055 * dt * 60;
        b.vy += -b.y * 0.00055 * dt * 60;
        b.vx *= 0.88;
        b.vy *= 0.88;
        b.x += b.vx;
        b.y += b.vy;
      });

      const isLight = themeRef.current === 'light';
      const getNodeColor = (cId: ConstellationId) =>
        isLight ? LIGHT_NODE_COLORS[cId] : CONSTELLATIONS[cId].color;

      // Clear canvas
      ctx.clearRect(0, 0, width, height);

      // 1. Deep space background starfield with parallax
      // Módulo sempre positivo: as estrelas não somem ao arrastar para longe
      const wrap = (v: number, size: number) => ((v % size) + size) % size;
      bgStars.forEach((s) => {
        const sx =
          wrap(s.x + cam.x * s.layer * cam.zoom + width * 1.5, width + 160) - 80;
        const sy =
          wrap(s.y + cam.y * s.layer * cam.zoom + height * 1.5, height + 160) - 80;
        const twinkle = 0.65 + 0.35 * Math.sin(t * s.speed + s.phase);
        ctx.globalAlpha = s.alpha * twinkle * (isLight ? 0.42 : 1);
        ctx.fillStyle = isLight ? '#64748B' : s.tint;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r * (isLight ? 1.15 : 1), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      // Occasional subtle shooting star (dark mode only)
      if (!isLight && !shootingStar && now > nextShootingTime) {
        shootingStar = {
          x: Math.random() * width * 0.7 + width * 0.15,
          y: Math.random() * height * 0.35,
          vx: 520 + Math.random() * 240,
          vy: 180 + Math.random() * 120,
          life: 0,
          maxLife: 0.75,
        };
        nextShootingTime = now + 9000 + Math.random() * 10000;
      }

      if (shootingStar && !isLight) {
        shootingStar.x += shootingStar.vx * dt;
        shootingStar.y += shootingStar.vy * dt;
        shootingStar.life += dt;
        const progress = shootingStar.life / shootingStar.maxLife;
        const alpha = Math.sin(progress * Math.PI) * 0.65;
        const grad = ctx.createLinearGradient(
          shootingStar.x,
          shootingStar.y,
          shootingStar.x - shootingStar.vx * 0.14,
          shootingStar.y - shootingStar.vy * 0.14
        );
        grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
        grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(shootingStar.x, shootingStar.y);
        ctx.lineTo(
          shootingStar.x - shootingStar.vx * 0.14,
          shootingStar.y - shootingStar.vy * 0.14
        );
        ctx.stroke();

        if (shootingStar.life >= shootingStar.maxLife) {
          shootingStar = null;
        }
      }

      // World transform helper
      const worldToScreen = (wx: number, wy: number) => ({
        x: (wx + cam.x) * cam.zoom + width / 2,
        y: (wy + cam.y) * cam.zoom + height / 2,
      });

      // 2. Soft Nebula Clouds per Constellation
      const clusterSums = new Map<
        ConstellationId,
        { x: number; y: number; count: number }
      >();
      currentNotes.forEach((n) => {
        const b = bodies.get(n.id);
        if (!b) return;
        const prev = clusterSums.get(n.constellation) ?? { x: 0, y: 0, count: 0 };
        prev.x += b.x;
        prev.y += b.y;
        prev.count += 1;
        clusterSums.set(n.constellation, prev);
      });

      clusterSums.forEach((sum, cId) => {
        if (activeFilterRef.current !== 'all' && activeFilterRef.current !== cId) {
          return;
        }
        const nodeColor = getNodeColor(cId);
        const center = worldToScreen(sum.x / sum.count, sum.y / sum.count);
        const radius = 240 * cam.zoom;
        const nebula = ctx.createRadialGradient(
          center.x,
          center.y,
          0,
          center.x,
          center.y,
          radius
        );
        nebula.addColorStop(0, hexToRgba(nodeColor, isLight ? 0.14 : 0.085));
        nebula.addColorStop(0.5, hexToRgba(nodeColor, isLight ? 0.045 : 0.025));
        nebula.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = nebula;
        ctx.beginPath();
        ctx.arc(center.x, center.y, radius, 0, Math.PI * 2);
        ctx.fill();
      });

      const focusId = hoveredIdRef.current || selectedIdRef.current;
      const connectedToFocus = new Set<string>();
      if (focusId) {
        connectedToFocus.add(focusId);
        edges.forEach(({ a, b }) => {
          if (a === focusId) connectedToFocus.add(b);
          if (b === focusId) connectedToFocus.add(a);
        });
      }

      const isVisibleByFilter = (n: NoteNode) =>
        activeFilterRef.current === 'all' || n.constellation === activeFilterRef.current;

      // 3. Constellation Filament Lines
      edges.forEach(({ a, b }) => {
        const na = noteMap.get(a);
        const nb = noteMap.get(b);
        const ba = bodies.get(a);
        const bb = bodies.get(b);
        if (!na || !nb || !ba || !bb) return;

        const filterMatch = isVisibleByFilter(na) && isVisibleByFilter(nb);
        const isHighlighted = focusId !== null && (a === focusId || b === focusId);

        let alpha = isLight ? 0.48 : 0.24;
        if (!filterMatch) alpha = 0.07;
        else if (focusId) alpha = isHighlighted ? (isLight ? 0.9 : 0.78) : 0.12;

        const pa = worldToScreen(ba.x, ba.y);
        const pb = worldToScreen(bb.x, bb.y);

        const grad = ctx.createLinearGradient(pa.x, pa.y, pb.x, pb.y);
        grad.addColorStop(0, hexToRgba(getNodeColor(na.constellation), alpha));
        grad.addColorStop(1, hexToRgba(getNodeColor(nb.constellation), alpha));

        ctx.strokeStyle = grad;
        ctx.lineWidth = isHighlighted ? (isLight ? 2.0 : 1.65) : (isLight ? 1.35 : 1.05);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();

        // Subtle traveling light pulse along highlighted constellation lines
        if (isHighlighted && filterMatch) {
          const pulsePos = (t * 0.55) % 1;
          const px = pa.x + (pb.x - pa.x) * pulsePos;
          const py = pa.y + (pb.y - pa.y) * pulsePos;
          const pulseGrad = ctx.createRadialGradient(px, py, 0, px, py, 8);
          pulseGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
          pulseGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = pulseGrad;
          ctx.beginPath();
          ctx.arc(px, py, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // 4. Luminous Constellation Stars (Notes)
      currentNotes.forEach((n, index) => {
        const b = bodies.get(n.id);
        if (!b) return;
        const pos = worldToScreen(b.x, b.y);
        const nodeColor = getNodeColor(n.constellation);
        const deg = degree.get(n.id) ?? 0;

        const filterMatch = isVisibleByFilter(n);
        const isSelected = selectedIdRef.current === n.id;
        const isHovered = hoveredIdRef.current === n.id;
        const isRelated = focusId ? connectedToFocus.has(n.id) : true;

        let dimFactor = 1;
        if (!filterMatch) dimFactor = 0.14;
        else if (focusId && !isRelated) dimFactor = 0.28;

        const baseRadius = (4.2 + Math.min(deg, 6) * 1.15) * Math.min(1.25, Math.max(0.7, cam.zoom));
        const pulse = 1 + 0.06 * Math.sin(t * 2.1 + index);
        const starRadius = baseRadius * (isSelected || isHovered ? 1.25 : pulse);

        // Outer Corona Glow
        const coronaRadius = starRadius * (isSelected || isHovered ? 5.2 : 3.8);
        const corona = ctx.createRadialGradient(
          pos.x,
          pos.y,
          0,
          pos.x,
          pos.y,
          coronaRadius
        );
        corona.addColorStop(0, hexToRgba(nodeColor, (isLight ? 0.45 : 0.55) * dimFactor));
        corona.addColorStop(0.35, hexToRgba(nodeColor, (isLight ? 0.18 : 0.18) * dimFactor));
        corona.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = corona;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, coronaRadius, 0, Math.PI * 2);
        ctx.fill();

        // Delicate 4-point diffraction spikes on bright/focused stars
        if (deg >= 2 || isSelected || isHovered) {
          const spikeLen = starRadius * (isSelected || isHovered ? 3.8 : 2.5);
          ctx.strokeStyle = hexToRgba(
            isLight ? nodeColor : '#FFFFFF',
            (isSelected || isHovered ? 0.55 : 0.26) * dimFactor
          );
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(pos.x - spikeLen, pos.y);
          ctx.lineTo(pos.x + spikeLen, pos.y);
          ctx.moveTo(pos.x, pos.y - spikeLen);
          ctx.lineTo(pos.x, pos.y + spikeLen);
          ctx.stroke();
        }

        // Apple-style orbital focus ring
        if (isSelected || isHovered) {
          ctx.strokeStyle = hexToRgba(nodeColor, isSelected ? 0.85 : 0.5);
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, starRadius + 7, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Star Core
        const coreGrad = ctx.createRadialGradient(
          pos.x,
          pos.y,
          0,
          pos.x,
          pos.y,
          starRadius
        );
        if (isLight) {
          coreGrad.addColorStop(0, hexToRgba(nodeColor, 0.98 * dimFactor));
          coreGrad.addColorStop(0.7, hexToRgba(nodeColor, 0.92 * dimFactor));
          coreGrad.addColorStop(1, hexToRgba(nodeColor, 0.45 * dimFactor));
        } else {
          coreGrad.addColorStop(0, `rgba(255, 255, 255, ${0.98 * dimFactor})`);
          coreGrad.addColorStop(0.45, hexToRgba(nodeColor, 0.95 * dimFactor));
          coreGrad.addColorStop(1, hexToRgba(nodeColor, 0.2 * dimFactor));
        }

        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, starRadius, 0, Math.PI * 2);
        ctx.fill();

        if (isLight) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.85 * dimFactor})`;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        // Crisp Label
        const showLabel =
          isSelected ||
          isHovered ||
          (focusId && isRelated && filterMatch) ||
          (filterMatch && (cam.zoom > 0.62 || deg >= 2));

        if (showLabel) {
          const fontSize = isSelected || isHovered ? 13 : 11.5;
          ctx.font = `${isSelected || isHovered ? 600 : 500} ${fontSize}px -apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';

          const labelAlpha =
            isSelected || isHovered
              ? 0.98
              : focusId && !isRelated
                ? 0.22
                : Math.min(0.88, 0.45 + cam.zoom * 0.4) * dimFactor;

          ctx.shadowColor = isLight ? 'rgba(255, 255, 255, 0.95)' : 'rgba(0, 0, 0, 0.9)';
          ctx.shadowBlur = 8;
          ctx.fillStyle = isLight
            ? `rgba(29, 29, 31, ${labelAlpha})`
            : `rgba(245, 245, 247, ${labelAlpha})`;
          ctx.fillText(n.title || 'Sem título', pos.x, pos.y + starRadius + 9);
          ctx.shadowBlur = 0;
        }
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      observer.disconnect();
    };
  }, []);

  // Coordinate helpers for pointer events
  const getWorldPos = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const cam = cameraRef.current;
    return {
      x: (sx - rect.width / 2) / cam.zoom - cam.x,
      y: (sy - rect.height / 2) / cam.zoom - cam.y,
    };
  };

  const findHitNode = (clientX: number, clientY: number): string | null => {
    const world = getWorldPos(clientX, clientY);
    const hitRadius = 20 / cameraRef.current.zoom;
    let closestId: string | null = null;
    let closestDist = Infinity;

    for (const n of notesRef.current) {
      if (
        activeFilterRef.current !== 'all' &&
        n.constellation !== activeFilterRef.current
      ) {
        continue;
      }
      const b = bodiesRef.current.get(n.id);
      if (!b) continue;
      const dx = b.x - world.x;
      const dy = b.y - world.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < hitRadius && d < closestDist) {
        closestDist = d;
        closestId = n.id;
      }
    }
    return closestId;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const hitId = findHitNode(e.clientX, e.clientY);
    pointerRef.current = {
      isDown: true,
      mode: hitId ? 'drag-node' : 'pan',
      dragNodeId: hitId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const p = pointerRef.current;

    if (!p.isDown) {
      const hit = findHitNode(e.clientX, e.clientY);
      hoveredIdRef.current = hit;
      if (canvas) {
        canvas.style.cursor = hit ? 'pointer' : 'grab';
      }
      return;
    }

    const dx = e.clientX - p.lastX;
    const dy = e.clientY - p.lastY;
    if (
      Math.abs(e.clientX - p.startX) > 4 ||
      Math.abs(e.clientY - p.startY) > 4
    ) {
      p.moved = true;
    }
    p.lastX = e.clientX;
    p.lastY = e.clientY;

    if (p.mode === 'pan') {
      if (canvas) canvas.style.cursor = 'grabbing';
      const cam = cameraRef.current;
      cam.targetX += dx / cam.zoom;
      cam.targetY += dy / cam.zoom;
      cam.x = cam.targetX;
      cam.y = cam.targetY;
    } else if (p.mode === 'drag-node' && p.dragNodeId) {
      const body = bodiesRef.current.get(p.dragNodeId);
      if (body) {
        body.x += dx / cameraRef.current.zoom;
        body.y += dy / cameraRef.current.zoom;
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const p = pointerRef.current;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (p.mode === 'drag-node' && p.dragNodeId) {
      const body = bodiesRef.current.get(p.dragNodeId);
      if (body && p.moved) {
        onUpdatePosition(p.dragNodeId, body.x, body.y);
      }
      if (!p.moved) {
        onSelectNote(p.dragNodeId);
      }
    } else if (p.mode === 'pan' && !p.moved) {
      onSelectNote(null);
    }

    pointerRef.current.isDown = false;
    pointerRef.current.mode = 'none';
    pointerRef.current.dragNodeId = null;
    if (canvasRef.current) {
      canvasRef.current.style.cursor = hoveredIdRef.current ? 'pointer' : 'grab';
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const cam = cameraRef.current;
    const factor = e.deltaY < 0 ? 1.09 : 0.91;
    const nextZoom = Math.min(2.6, Math.max(0.35, cam.targetZoom * factor));
    cam.targetZoom = nextZoom;
    onZoomChange(nextZoom);
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const hit = findHitNode(e.clientX, e.clientY);
    if (!hit) {
      const world = getWorldPos(e.clientX, e.clientY);
      onCreateAtPosition(world.x, world.y);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
      onDoubleClick={handleDoubleClick}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        touchAction: 'none',
      }}
    />
  );
};
