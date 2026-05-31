import { useRef, useEffect } from 'react';
import { SimulationParams, SimulationResult } from '../App';

interface HydraulicCylinderSimulatorProps {
  params: SimulationParams;
  result: SimulationResult | null;
  isAnimating: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  opacity: number;
}

interface StreamLine {
  points: { x: number; y: number; width: number }[];
  progress: number;
  speed: number;
}

interface PressurePoint {
  x: number;
  y: number;
  pressure: number;
}

export default function HydraulicCylinderSimulator({
  params,
  result,
  isAnimating
}: HydraulicCylinderSimulatorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const streamLinesRef = useRef<StreamLine[]>([]);
  const animationRef = useRef<number>();
  const timeRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * window.devicePixelRatio;
      canvas.height = rect.height * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const animate = () => {
      if (isAnimating) {
        timeRef.current += 0.016;
        updateStreamLines();
      }
      
      draw(ctx, canvas.getBoundingClientRect().width, canvas.getBoundingClientRect().height);
      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [params, result, isAnimating]);

  const updateStreamLines = () => {
    streamLinesRef.current = streamLinesRef.current.filter(line => {
      line.progress += line.speed * 0.02;
      return line.progress < 1;
    });
  };

  const draw = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.clearRect(0, 0, width, height);

    const centerY = height / 2;
    const cylinderLeft = width * 0.1;
    const cylinderRight = width * 0.9;
    const cylinderHeight = height * 0.4;
    const cylinderTop = centerY - cylinderHeight / 2;
    const cylinderBottom = centerY + cylinderHeight / 2;

    drawPressureField(ctx, cylinderLeft, cylinderRight, cylinderTop, cylinderBottom, params.pressureDiff);

    drawCylinder(ctx, cylinderLeft, cylinderRight, cylinderTop, cylinderBottom);

    const pistonX = width * 0.4 + Math.sin(timeRef.current * 0.5) * 20;
    const sealGap = 2 + params.sealWear * 15;
    
    drawPiston(ctx, pistonX, cylinderTop, cylinderBottom, sealGap);

    drawSeal(ctx, pistonX + 25, cylinderTop, cylinderBottom, sealGap, params.sealWear);

    if (result && result.velocityProfile) {
      drawVelocityProfile(ctx, pistonX + 25, cylinderTop, cylinderBottom, sealGap, result.velocityProfile);
    }

    if (result && result.pressureDistribution) {
      drawPressureDistribution(ctx, pistonX + 25, cylinderLeft, cylinderRight, cylinderTop, cylinderBottom, result.pressureDistribution);
    }

    drawStreamLines(ctx, cylinderLeft, cylinderRight, cylinderTop, cylinderBottom, params.pressureDiff);

    if (result && result.leakageRate > 0.01) {
      drawLeakageParticles(ctx, pistonX + 25, cylinderTop, cylinderBottom, sealGap, result.leakageRate);
    }

    drawPressureLabels(ctx, cylinderLeft, cylinderRight, centerY, params.pressureDiff);

    drawLegend(ctx, width, height);
  };

  const drawPressureField = (
    ctx: CanvasRenderingContext2D,
    left: number,
    right: number,
    top: number,
    bottom: number,
    pressureDiff: number
  ) => {
    const midX = (left + right) / 2;

    const leftGradient = ctx.createLinearGradient(left, top, midX, top);
    leftGradient.addColorStop(0, `rgba(59, 130, 246, ${0.15 + (pressureDiff / 30) * 0.35})`);
    leftGradient.addColorStop(1, `rgba(59, 130, 246, ${0.05 + (pressureDiff / 30) * 0.1})`);
    ctx.fillStyle = leftGradient;
    ctx.fillRect(left, top, midX - left, bottom - top);

    const rightGradient = ctx.createLinearGradient(midX, top, right, top);
    rightGradient.addColorStop(0, 'rgba(100, 116, 139, 0.1)');
    rightGradient.addColorStop(1, 'rgba(100, 116, 139, 0.05)');
    ctx.fillStyle = rightGradient;
    ctx.fillRect(midX, top, right - midX, bottom - top);

    for (let i = 0; i < 8; i++) {
      const y = top + 25 + i * ((bottom - top - 50) / 7);
      const arrowLength = 15 + (pressureDiff / 30) * 25;
      
      ctx.strokeStyle = `rgba(59, 130, 246, ${0.25 + (i / 8) * 0.35})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(left + 25, y);
      ctx.lineTo(left + 25 + arrowLength, y);
      ctx.lineTo(left + 18 + arrowLength, y - 6);
      ctx.moveTo(left + 25 + arrowLength, y);
      ctx.lineTo(left + 18 + arrowLength, y + 6);
      ctx.stroke();
    }

    if (result?.pressureDistribution) {
      const midY = (top + bottom) / 2;
      const barWidth = (midX - left) / result.pressureDistribution.length;
      
      result.pressureDistribution.forEach((pressure, i) => {
        const x = left + i * barWidth;
        const barHeight = (pressure / (params.pressureDiff * 1e6)) * 20;
        
        ctx.fillStyle = `rgba(59, 130, 246, ${0.3 + (pressure / (params.pressureDiff * 1e6)) * 0.4})`;
        ctx.fillRect(x, midY - barHeight, barWidth - 2, barHeight * 2);
      });
    }
  };

  const drawCylinder = (
    ctx: CanvasRenderingContext2D,
    left: number,
    right: number,
    top: number,
    bottom: number
  ) => {
    const wallThickness = 15;

    ctx.fillStyle = '#475569';
    ctx.fillRect(left - wallThickness, top - wallThickness, wallThickness, bottom - top + wallThickness * 2);

    ctx.fillStyle = '#334155';
    ctx.fillRect(left, top - wallThickness, right - left, wallThickness);
    ctx.fillRect(left, bottom, right - left, wallThickness);

    const wallGradient = ctx.createLinearGradient(left, top, left + 30, top);
    wallGradient.addColorStop(0, '#64748b');
    wallGradient.addColorStop(0.5, '#475569');
    wallGradient.addColorStop(1, '#334155');
    ctx.fillStyle = wallGradient;
    ctx.fillRect(left, top, 15, bottom - top);

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(right, top);
    ctx.lineTo(right, bottom);
    ctx.lineTo(left, bottom);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(right, top, 8, wallThickness, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(right, bottom, 8, wallThickness, 0, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawPiston = (
    ctx: CanvasRenderingContext2D,
    x: number,
    top: number,
    bottom: number,
    gap: number
  ) => {
    const pistonWidth = 30;
    const rodWidth = 20;
    const rodX = x - 80;

    ctx.fillStyle = '#64748b';
    ctx.fillRect(rodX, (top + bottom) / 2 - rodWidth / 2, x - rodX + 10, rodWidth);

    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const ringX = rodX + 10 + i * 15;
      ctx.beginPath();
      ctx.moveTo(ringX, (top + bottom) / 2 - rodWidth / 2);
      ctx.lineTo(ringX, (top + bottom) / 2 + rodWidth / 2);
      ctx.stroke();
    }

    const pistonGradient = ctx.createLinearGradient(x, top + gap, x + pistonWidth, top + gap);
    pistonGradient.addColorStop(0, '#3b82f6');
    pistonGradient.addColorStop(0.5, '#2563eb');
    pistonGradient.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = pistonGradient;
    ctx.fillRect(x, top + gap, pistonWidth, bottom - top - gap * 2);

    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, top + gap, pistonWidth, bottom - top - gap * 2);

    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(x + 5, top + gap + 10, pistonWidth - 10, 8);
    ctx.fillRect(x + 5, bottom - gap - 18, pistonWidth - 10, 8);
  };

  const drawSeal = (
    ctx: CanvasRenderingContext2D,
    x: number,
    top: number,
    bottom: number,
    gap: number,
    wear: number
  ) => {
    const sealWidth = 15;
    const sealThickness = 10;

    const wearColor = wear < 0.3 ? '#22c55e' : wear < 0.6 ? '#eab308' : '#ef4444';

    ctx.fillStyle = wearColor;
    ctx.beginPath();
    ctx.moveTo(x, top + gap - sealThickness / 2);
    ctx.lineTo(x + sealWidth, top + gap);
    ctx.lineTo(x + sealWidth, top + gap + sealThickness);
    ctx.lineTo(x, top + gap + sealThickness / 2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x, bottom - gap + sealThickness / 2);
    ctx.lineTo(x + sealWidth, bottom - gap - sealThickness);
    ctx.lineTo(x + sealWidth, bottom - gap);
    ctx.lineTo(x, bottom - gap - sealThickness / 2);
    ctx.closePath();
    ctx.fill();

    if (result?.gapDistribution) {
      const midY = (top + bottom) / 2;
      const barWidth = 3;
      
      result.gapDistribution.forEach((gapVal, i) => {
        const xPos = x + i * barWidth;
        const height = Math.min(gapVal * 500, 15);
        
        ctx.fillStyle = `rgba(251, 146, 60, 0.4)`;
        ctx.fillRect(xPos, midY - height / 2, barWidth - 1, height);
      });
    }

    if (wear > 0.5) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(x + sealWidth, top + gap + sealThickness / 2);
      ctx.lineTo(x + sealWidth + 20, top);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + sealWidth, bottom - gap - sealThickness / 2);
      ctx.lineTo(x + sealWidth + 20, bottom);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  };

  const drawVelocityProfile = (
    ctx: CanvasRenderingContext2D,
    sealX: number,
    top: number,
    bottom: number,
    gap: number,
    velocityProfile: number[]
  ) => {
    const sealY = top + gap + 5;
    const maxVel = Math.max(...velocityProfile, 1);
    
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    velocityProfile.forEach((vel, i) => {
      const x = sealX + 5 + i * 2;
      const y = sealY + (vel / maxVel) * 20;
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();

    ctx.fillStyle = 'rgba(59, 130, 246, 0.3)';
    ctx.beginPath();
    ctx.moveTo(sealX + 5, sealY);
    velocityProfile.forEach((vel, i) => {
      const x = sealX + 5 + i * 2;
      const y = sealY + (vel / maxVel) * 20;
      ctx.lineTo(x, y);
    });
    ctx.lineTo(sealX + 5 + (velocityProfile.length - 1) * 2, sealY);
    ctx.closePath();
    ctx.fill();
  };

  const drawPressureDistribution = (
    ctx: CanvasRenderingContext2D,
    sealX: number,
    left: number,
    right: number,
    top: number,
    bottom: number,
    pressureDistribution: number[]
  ) => {
    const startX = sealX + 20;
    const endX = right - 20;
    const maxPressure = Math.max(...pressureDistribution, 1);
    const midY = top - 30;

    ctx.strokeStyle = 'rgba(251, 146, 60, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();

    pressureDistribution.forEach((pressure, i) => {
      const progress = i / (pressureDistribution.length - 1);
      const x = startX + progress * (endX - startX);
      const y = midY - (pressure / maxPressure) * 25;
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();

    ctx.fillStyle = 'rgba(251, 146, 60, 0.2)';
    ctx.beginPath();
    ctx.moveTo(startX, midY);
    pressureDistribution.forEach((pressure, i) => {
      const progress = i / (pressureDistribution.length - 1);
      const x = startX + progress * (endX - startX);
      const y = midY - (pressure / maxPressure) * 25;
      ctx.lineTo(x, y);
    });
    ctx.lineTo(endX, midY);
    ctx.closePath();
    ctx.fill();
  };

  const drawStreamLines = (
    ctx: CanvasRenderingContext2D,
    left: number,
    right: number,
    top: number,
    bottom: number,
    pressureDiff: number
  ) => {
    const lineCount = Math.max(3, Math.floor(pressureDiff * 0.5));
    
    if (isAnimating && Math.random() < 0.1) {
      const midY = (top + bottom) / 2;
      const offset = (Math.random() - 0.5) * (bottom - top - 60);
      const startY = midY + offset;
      
      streamLinesRef.current.push({
        points: [],
        progress: 0,
        speed: 0.5 + Math.random() * 0.5
      });
      
      const line = streamLinesRef.current[streamLinesRef.current.length - 1];
      for (let i = 0; i <= 50; i++) {
        const t = i / 50;
        const x = left + 30 + t * (right - left - 60);
        const curveY = startY + Math.sin(t * Math.PI * 2) * 10;
        line.points.push({
          x,
          y: curveY,
          width: 2 + Math.sin(t * Math.PI) * 2
        });
      }
    }

    streamLinesRef.current.forEach(line => {
      const visiblePoints = Math.floor(line.progress * line.points.length);
      
      ctx.strokeStyle = `rgba(96, 165, 250, ${0.3 + line.progress * 0.4})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      
      for (let i = 0; i < visiblePoints; i++) {
        const point = line.points[i];
        if (i === 0) {
          ctx.moveTo(point.x, point.y);
        } else {
          ctx.lineTo(point.x, point.y);
        }
      }
      ctx.stroke();

      if (visiblePoints > 0) {
        const head = line.points[visiblePoints - 1];
        ctx.fillStyle = `rgba(96, 165, 250, ${0.5 + line.progress * 0.3})`;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  };

  const drawLeakageParticles = (
    ctx: CanvasRenderingContext2D,
    sealX: number,
    top: number,
    bottom: number,
    gap: number,
    leakageRate: number
  ) => {
    if (isAnimating && Math.random() < leakageRate / 3) {
      for (let i = 0; i < Math.ceil(leakageRate / 1.5); i++) {
        const isTop = Math.random() > 0.5;
        particlesRef.current.push({
          x: sealX + 15,
          y: isTop ? top + gap + 8 : bottom - gap - 8,
          vx: 3 + Math.random() * 4,
          vy: (isTop ? -1 : 1) * (0.5 + Math.random() * 1.5),
          life: 0,
          maxLife: 80 + Math.random() * 60,
          size: 2 + Math.random() * 4,
          opacity: 0.6 + Math.random() * 0.4
        });
      }
    }

    particlesRef.current = particlesRef.current.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life++;

      if (p.life > p.maxLife) return false;

      const alpha = (1 - p.life / p.maxLife) * p.opacity;
      const size = p.size * (1 - p.life / p.maxLife * 0.5);
      
      ctx.fillStyle = `rgba(251, 146, 60, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(251, 146, 60, ${alpha * 0.3})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 3, p.y - p.vy * 3);
      ctx.stroke();

      return true;
    });
  };

  const drawPressureLabels = (
    ctx: CanvasRenderingContext2D,
    left: number,
    right: number,
    centerY: number,
    pressureDiff: number
  ) => {
    ctx.fillStyle = '#60a5fa';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`P1 = ${pressureDiff.toFixed(1)} MPa`, left + 80, centerY - 80);

    ctx.fillStyle = '#94a3b8';
    ctx.fillText('P2 = 0 MPa', right - 60, centerY - 80);

    ctx.fillStyle = '#f97316';
    ctx.fillText(`ΔP = ${pressureDiff.toFixed(1)} MPa`, (left + right) / 2, 40);

    if (result?.effectiveClearance) {
      ctx.fillStyle = '#22c55e';
      ctx.font = '12px "JetBrains Mono", monospace';
      ctx.fillText(`h = ${result.effectiveClearance.toFixed(4)} mm`, (left + right) / 2, 60);
    }
  };

  const drawLegend = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const legendX = width - 160;
    const legendY = height - 100;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(legendX - 10, legendY - 10, 150, 95);
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.3)';
    ctx.strokeRect(legendX - 10, legendY - 10, 150, 95);

    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(legendX, legendY, 12, 12);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('活塞', legendX + 20, legendY + 10);

    ctx.fillStyle = '#22c55e';
    ctx.fillRect(legendX, legendY + 20, 12, 12);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('密封(新)', legendX + 20, legendY + 30);

    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(legendX, legendY + 48);
    ctx.lineTo(legendX + 12, legendY + 48);
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('流线', legendX + 20, legendY + 52);

    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(legendX + 6, legendY + 68, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('泄漏油液', legendX + 20, legendY + 72);
  };

  return (
    <div className="w-full">
      <h2 className="title-font text-xl font-bold text-blue-400 mb-4 flex items-center gap-2">
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
        </svg>
        液压缸仿真视图
      </h2>
      <canvas
        ref={canvasRef}
        className="w-full rounded-xl bg-slate-900/50"
        style={{ height: '400px' }}
      />
      <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-blue-500"></span>
          <span className="text-slate-400">活塞位置: 动态模拟</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-blue-400"></span>
          <span className="text-slate-400">压力流线: 实时渲染</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-orange-500"></span>
          <span className="text-slate-400">泄漏强度: {result ? (result.leakageRate > 1 ? '高' : result.leakageRate > 0.1 ? '中' : '低') : '-'}</span>
        </div>
      </div>
    </div>
  );
}
