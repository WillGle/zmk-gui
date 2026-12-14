import {
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
} from "react";

export interface PerfChartProps {
  // Timestamps (Date.now()) of every counted key press, owned by the parent.
  timestampsRef: MutableRefObject<number[]>;
  // Increment to clear the chart history (e.g. on Reset).
  resetKey: number;
}

const MAX_HISTORY = 100;
const SAMPLE_INTERVAL_MS = 100;
const CPS_WINDOW_MS = 1000;
const RETENTION_MS = 60000;

// Rolling CPS line chart: samples presses-per-second every 100ms and draws
// the last 100 samples as a filled line, with live CPS/APM overlay values.
export const PerfChart = ({ timestampsRef, resetKey }: PerfChartProps) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const historyRef = useRef<number[]>([]);
  const lastSampleRef = useRef(0);
  const sizeRef = useRef({ width: 0, height: 0 });
  const [cps, setCps] = useState(0);

  useEffect(() => {
    historyRef.current = [];
    lastSampleRef.current = 0;
    setCps(0);
  }, [resetKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      const { clientWidth, clientHeight } = wrap;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.round(clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(clientHeight * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sizeRef.current = { width: clientWidth, height: clientHeight };
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);

    let frame = 0;
    let cancelled = false;

    const draw = () => {
      const { width, height } = sizeRef.current;
      if (width === 0 || height === 0) return;
      ctx.clearRect(0, 0, width, height);
      const history = historyRef.current;
      if (history.length < 2) return;

      const maxY = Math.max(...history, 10);
      const stepX = width / (history.length - 1);
      ctx.beginPath();
      history.forEach((value, index) => {
        const x = index * stepX;
        const y = height - (value / maxY) * (height * 0.8) - height * 0.1;
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.lineJoin = "round";
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#a974f0";
      ctx.stroke();
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fillStyle = "rgba(139, 47, 214, 0.35)";
      ctx.fill();
    };

    const loop = () => {
      if (cancelled) return;
      const now = Date.now();
      const timestamps = timestampsRef.current ?? [];
      const cutoff = now - CPS_WINDOW_MS;
      let recent = 0;
      for (const t of timestamps) if (t > cutoff) recent++;
      if (timestamps.length > 0 && timestamps[0] < now - RETENTION_MS) {
        timestampsRef.current = timestamps.filter((t) => t > now - RETENTION_MS);
      }
      setCps((prev) => (prev === recent ? prev : recent));

      if (now - lastSampleRef.current >= SAMPLE_INTERVAL_MS) {
        historyRef.current.push(recent);
        if (historyRef.current.length > MAX_HISTORY) {
          historyRef.current.shift();
        }
        lastSampleRef.current = now;
      }
      draw();
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [timestampsRef]);

  return (
    <div ref={wrapRef} className="relative min-h-[110px] flex-1 overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="pointer-events-none absolute right-2 top-2 flex gap-2">
        <div className="rounded border border-base-content/10 bg-base-100/85 px-2.5 py-1 text-center backdrop-blur-sm">
          <span className="block text-[10px] leading-tight text-base-content/55">
            CPS
          </span>
          <span className="block text-base font-bold leading-tight text-primary">
            {cps}
          </span>
        </div>
        <div className="rounded border border-base-content/10 bg-base-100/85 px-2.5 py-1 text-center backdrop-blur-sm">
          <span className="block text-[10px] leading-tight text-base-content/55">
            APM
          </span>
          <span className="block text-base font-bold leading-tight text-primary">
            {cps * 60}
          </span>
        </div>
      </div>
    </div>
  );
};
