import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import {
  Activity,
  ArrowLeft,
  ChartBar,
  Command,
  Maximize,
  Minimize,
  Option,
  RotateCcw,
  Save,
  Volume2,
  VolumeX,
} from "lucide-react";

import {
  buildKeyTestRows,
  collectKeyTestCodes,
  keyTestKeyLabel,
  labelForKeyCode,
  type KeyTestKeyDef,
  type KeyTestLayoutSize,
  type KeyTestStyle,
  type KeyTestType,
} from "./keytestLayout";
import { PerfChart } from "./PerfChart";
import { ThemePicker } from "../theme/ThemePicker";

const CHATTER_WINDOW_MS = 70;
const MAX_HISTORY = 500;

interface HistoryItem {
  code: string;
  label: string;
}

const unitPx = (units: number) => units * 56 - 6;

const WindowsLogo = () => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className="size-4"
    aria-hidden="true"
  >
    <path d="M3 5.1 10.4 4v7.3H3V5.1Zm0 13.8 7.4 1v-7.2H3v6.2Zm8.2 1.1L21 21.4v-8.8h-9.8v7.4Zm0-16.2v7.5H21V2.6l-9.8 1Z" />
  </svg>
);

const ControlGroup = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div className="flex flex-col gap-1">
    <span className="text-xs font-semibold uppercase tracking-wide text-base-content/55">
      {label}
    </span>
    <div className="flex items-center gap-1">{children}</div>
  </div>
);

const groupButtonStyles =
  "inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium text-base-content/60 transition hover:text-base-content disabled:pointer-events-none disabled:opacity-40";
const groupButtonActiveStyles =
  "bg-base-content/10 text-primary shadow-sm hover:text-primary";

export const KeyTestPage = () => {
  const [layout, setLayout] = useState<KeyTestLayoutSize>("100");
  const [style, setStyle] = useState<KeyTestStyle>("win");
  const [type, setType] = useState<KeyTestType>("desktop");
  const [soundOn, setSoundOn] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [counts, setCounts] = useState<ReadonlyMap<string, number>>(new Map());
  const [activeKeys, setActiveKeys] = useState<ReadonlySet<string>>(new Set());
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [chatterCodes, setChatterCodes] = useState<ReadonlySet<string>>(
    new Set()
  );
  const [chatterCount, setChatterCount] = useState(0);
  const [maxRollover, setMaxRollover] = useState(0);
  const [lastCode, setLastCode] = useState("-");
  const [scanStats, setScanStats] = useState({ rate: "-", interval: "-" });
  const [resetKey, setResetKey] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const pressTimesRef = useRef<number[]>([]);
  const countsRef = useRef(new Map<string, number>());
  const activeRef = useRef(new Set<string>());
  const chatterCountsRef = useRef(new Map<string, number>());
  const lastKeyUpRef = useRef(new Map<string, number>());
  const lastEventTimeRef = useRef<number | null>(null);
  const minIntervalRef = useRef(Number.POSITIVE_INFINITY);
  const audioRef = useRef<AudioContext | null>(null);

  const rows = useMemo(() => buildKeyTestRows({ layout, type }), [layout, type]);
  const codes = useMemo(() => collectKeyTestCodes(rows), [rows]);
  const rowsByCode = useMemo(() => {
    const map = new Map<string, KeyTestKeyDef>();
    for (const row of rows)
      for (const item of row.items)
        if (item.kind === "key") map.set(item.key.code, item.key);
    return map;
  }, [rows]);

  // Mirrors for the window-level listeners (registered once).
  const styleRef = useRef(style);
  styleRef.current = style;
  const typeRef = useRef(type);
  typeRef.current = type;
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  const rowsByCodeRef = useRef(rowsByCode);
  rowsByCodeRef.current = rowsByCode;

  const ensureAudio = useCallback(() => {
    if (!audioRef.current) {
      const Ctx =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (Ctx) audioRef.current = new Ctx();
    }
    if (audioRef.current?.state === "suspended") {
      void audioRef.current.resume();
    }
    return audioRef.current;
  }, []);

  const playClick = useCallback(() => {
    const ctx = ensureAudio();
    if (!ctx) return;
    const start = ctx.currentTime;

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(200, start);
    osc.frequency.exponentialRampToValueAtTime(80, start + 0.08);
    oscGain.gain.setValueAtTime(0, start);
    oscGain.gain.linearRampToValueAtTime(0.4, start + 0.005);
    oscGain.gain.exponentialRampToValueAtTime(0.01, start + 0.08);
    osc.connect(oscGain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.1);

    const length = Math.round(ctx.sampleRate * 0.03);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 600;
    filter.Q.value = 0.5;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.25, start);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, start + 0.03);
    noise.connect(filter).connect(noiseGain).connect(ctx.destination);
    noise.start(start);
  }, [ensureAudio]);

  const recordPress = useCallback((code: string, label: string) => {
    pressTimesRef.current.push(Date.now());
    countsRef.current.set(code, (countsRef.current.get(code) ?? 0) + 1);
    setCounts(new Map(countsRef.current));
    setHistory((prev) => [{ code, label }, ...prev].slice(0, MAX_HISTORY));
    setLastCode(code);
  }, []);

  useEffect(() => {
    const syncActive = () => setActiveKeys(new Set(activeRef.current));

    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      if (soundRef.current) playClick();
      if (event.repeat) return;

      const code = event.code;
      if (!code) return;
      const now = performance.now();

      if (lastEventTimeRef.current !== null) {
        const interval = now - lastEventTimeRef.current;
        if (interval > 0 && interval < 3000) {
          minIntervalRef.current = Math.min(minIntervalRef.current, interval);
          setScanStats({
            rate: `${Math.round(1000 / minIntervalRef.current)} Hz`,
            interval: `${interval.toFixed(1)} ms`,
          });
        }
      } else {
        setScanStats({ rate: "0 Hz", interval: "0.0 ms" });
      }
      lastEventTimeRef.current = now;

      if (activeRef.current.has(code)) return;

      const lastUp = lastKeyUpRef.current.get(code);
      if (lastUp !== undefined && now - lastUp < CHATTER_WINDOW_MS) {
        chatterCountsRef.current.set(
          code,
          (chatterCountsRef.current.get(code) ?? 0) + 1
        );
        setChatterCodes(new Set(chatterCountsRef.current.keys()));
        setChatterCount((value) => value + 1);
      }

      activeRef.current.add(code);
      setMaxRollover((value) => Math.max(value, activeRef.current.size));
      recordPress(
        code,
        labelForKeyCode(code, event.key, rowsByCodeRef.current, styleRef.current)
      );
      syncActive();
    };

    const onKeyUp = (event: KeyboardEvent) => {
      activeRef.current.delete(event.code);
      lastKeyUpRef.current.set(event.code, performance.now());
      syncActive();
    };

    const onBlur = () => {
      activeRef.current.clear();
      syncActive();
    };

    const mouseLabel = (button: number) =>
      button === 0 ? "Left Click" : button === 1 ? "Middle Click" : "Right Click";

    const onMouseDown = (event: globalThis.MouseEvent) => {
      if (typeRef.current !== "laptop") return;
      if (soundRef.current) playClick();
      const code = `Mouse${event.button}`;
      if (activeRef.current.has(code)) return;
      activeRef.current.add(code);
      setMaxRollover((value) => Math.max(value, activeRef.current.size));
      recordPress(code, mouseLabel(event.button));
      syncActive();
    };

    const onMouseUp = (event: globalThis.MouseEvent) => {
      if (typeRef.current !== "laptop") return;
      activeRef.current.delete(`Mouse${event.button}`);
      syncActive();
    };

    const onContextMenu = (event: globalThis.MouseEvent) => {
      if (typeRef.current === "laptop") event.preventDefault();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    window.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("contextmenu", onContextMenu);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("contextmenu", onContextMenu);
    };
  }, [playClick, recordPress]);

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const reset = () => {
    countsRef.current.clear();
    activeRef.current.clear();
    chatterCountsRef.current.clear();
    lastKeyUpRef.current.clear();
    lastEventTimeRef.current = null;
    minIntervalRef.current = Number.POSITIVE_INFINITY;
    pressTimesRef.current = [];
    setCounts(new Map());
    setActiveKeys(new Set());
    setHistory([]);
    setChatterCodes(new Set());
    setChatterCount(0);
    setMaxRollover(0);
    setLastCode("-");
    setScanStats({ rate: "-", interval: "-" });
    setResetKey((value) => value + 1);
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void containerRef.current?.requestFullscreen();
    }
  };

  const saveReport = () => {
    const tested = codes.filter((code) => (counts.get(code) ?? 0) > 0);
    const untested = codes
      .filter((code) => !counts.has(code))
      .map((code) => labelForKeyCode(code, undefined, rowsByCode, style));
    const totalPresses = [...counts.values()].reduce((a, b) => a + b, 0);
    const lines = [
      "Keytest — Keyboard test results",
      `Date: ${new Date().toLocaleString()}`,
      `Layout: ${layout}% / ${style}/${type}`,
      "",
      `Tested keys: ${tested.length}/${codes.length}`,
      `Total presses: ${totalPresses}`,
      `Max rollover(NKRO): ${maxRollover}`,
      `Chatter/double-press events: ${chatterCount}`,
      "",
      `Untested keys(${untested.length}): ${untested.join(",") || "none — all keys tested"}`,
    ];
    if (chatterCountsRef.current.size) {
      const entries = [...chatterCountsRef.current.entries()].map(
        ([code, count]) => `${code} x${count}`
      );
      lines.push("", `Keys with chatter: ${entries.join(",")}`);
    }
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `keytest_${new Date()
      .toISOString()
      .slice(0, 19)
      .replace(/[T:]/g, "-")}.txt`;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const blurAfter = (event: MouseEvent<HTMLElement>) => event.currentTarget.blur();

  // Derived stats
  let totalPresses = 0;
  let mostPressedCode: string | null = null;
  let mostPressedCount = 0;
  counts.forEach((count, code) => {
    totalPresses += count;
    if (count > mostPressedCount) {
      mostPressedCount = count;
      mostPressedCode = code;
    }
  });
  const testedCount = codes.filter((code) => (counts.get(code) ?? 0) > 0).length;
  const allTested = codes.length > 0 && testedCount >= codes.length;
  const statusText = allTested
    ? chatterCount > 0
      ? "⚠ Chatter found"
      : "✓ All keys OK"
    : codes.length > 0
      ? `${codes.length - testedCount}left`
      : "-";

  const renderKeyLabel = (def: KeyTestKeyDef) => {
    if (def.code === "MetaLeft" || def.code === "MetaRight") {
      return style === "mac" ? (
        <span className="inline-flex items-center justify-center gap-1">
          <Command className="size-4" aria-hidden="true" />
        </span>
      ) : (
        <span className="inline-flex items-center justify-center gap-1">
          <WindowsLogo />
        </span>
      );
    }
    if ((def.code === "AltLeft" || def.code === "AltRight") && style === "mac") {
      return (
        <span className="inline-flex items-center justify-center gap-1">
          <Option className="size-4" aria-hidden="true" />
        </span>
      );
    }
    return keyTestKeyLabel(def, style);
  };

  const statCard = (
    label: string,
    value: React.ReactNode,
    options: { tone?: "highlight" | "bad" | "ok"; small?: boolean } = {}
  ) => (
    <div className="flex flex-col gap-0.5 rounded-lg bg-base-100 px-3 py-2.5">
      <span className="text-[11px] leading-tight text-base-content/55">{label}</span>
      <span
        className={`font-bold leading-tight ${
          options.small ? "font-mono text-[15px]" : "text-lg"
        } ${
          options.tone === "highlight"
            ? "text-primary"
            : options.tone === "bad"
              ? "text-red-500"
              : options.tone === "ok"
                ? "text-emerald-500"
                : ""
        }`}
      >
        {value}
      </span>
    </div>
  );

  return (
    <div
      ref={containerRef}
      className="h-full overflow-y-auto bg-base-300 text-base-content"
    >
      <div
        className={`mx-auto flex min-h-full w-full max-w-[1600px] flex-col gap-4 p-4 ${
          isFullscreen ? "justify-center overflow-y-auto p-6" : ""
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <a
            href="#/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-base-content/65 transition hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to editor
          </a>
          <div className="flex items-center gap-3">
            <p className="hidden text-xs text-base-content/50 sm:block">
              Press any key on your keyboard to test it
            </p>
            <ThemePicker />
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-center gap-x-8 gap-y-4 rounded-2xl border border-base-content/10 bg-base-200 px-4 py-3 shadow-sm">
          <ControlGroup label="Layout Size">
            {(["100", "80", "60"] as KeyTestLayoutSize[]).map((value) => (
              <button
                key={value}
                type="button"
                disabled={type === "laptop"}
                onClick={(e) => {
                  setLayout(value);
                  blurAfter(e);
                }}
                className={`${groupButtonStyles} ${
                  layout === value ? groupButtonActiveStyles : ""
                }`}
              >
                {value}%
              </button>
            ))}
          </ControlGroup>

          <ControlGroup label="OS">
            <button
              type="button"
              onClick={(e) => {
                setStyle("win");
                blurAfter(e);
              }}
              className={`${groupButtonStyles} ${
                style === "win" ? groupButtonActiveStyles : ""
              }`}
            >
              Windows
            </button>
            <button
              type="button"
              onClick={(e) => {
                setStyle("mac");
                blurAfter(e);
              }}
              className={`${groupButtonStyles} ${
                style === "mac" ? groupButtonActiveStyles : ""
              }`}
            >
              Mac
            </button>
          </ControlGroup>

          <ControlGroup label="Type">
            <button
              type="button"
              onClick={(e) => {
                setType("desktop");
                blurAfter(e);
              }}
              className={`${groupButtonStyles} ${
                type === "desktop" ? groupButtonActiveStyles : ""
              }`}
            >
              Desktop
            </button>
            <button
              type="button"
              onClick={(e) => {
                setType("laptop");
                setLayout("100");
                blurAfter(e);
              }}
              className={`${groupButtonStyles} ${
                type === "laptop" ? groupButtonActiveStyles : ""
              }`}
            >
              Laptop
            </button>
          </ControlGroup>

          <ControlGroup label="Sound">
            <button
              type="button"
              aria-pressed={soundOn}
              onClick={(e) => {
                const next = !soundOn;
                setSoundOn(next);
                if (next) {
                  ensureAudio();
                  // Play a click as feedback (audio not yet allowed to run
                  // from the state update, so defer to the next frame).
                  requestAnimationFrame(() => playClick());
                }
                blurAfter(e);
              }}
              className={`${groupButtonStyles} ${
                soundOn ? groupButtonActiveStyles : ""
              }`}
            >
              {soundOn ? (
                <Volume2 className="size-4" aria-hidden="true" />
              ) : (
                <VolumeX className="size-4" aria-hidden="true" />
              )}
              {soundOn ? "On" : "Off"}
            </button>
          </ControlGroup>

          <ControlGroup label="Action">
            <button
              type="button"
              onClick={(e) => {
                toggleFullscreen();
                blurAfter(e);
              }}
              className={`${groupButtonStyles} ${
                isFullscreen ? groupButtonActiveStyles : ""
              }`}
            >
              {isFullscreen ? (
                <Minimize className="size-4" aria-hidden="true" />
              ) : (
                <Maximize className="size-4" aria-hidden="true" />
              )}
              Fullscreen
            </button>
            <button
              type="button"
              onClick={(e) => {
                saveReport();
                blurAfter(e);
              }}
              className={groupButtonStyles}
            >
              <Save className="size-4" aria-hidden="true" />
              Save
            </button>
            <button
              type="button"
              onClick={(e) => {
                reset();
                blurAfter(e);
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-red-500/10 px-4 py-2 text-sm font-medium text-red-500 transition hover:bg-red-500 hover:text-white"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Reset
            </button>
          </ControlGroup>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-base-content/10 bg-base-200 px-4 py-2 shadow-sm">
          <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto whitespace-nowrap py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {history.length === 0 ? (
              <span className="text-sm italic text-base-content/50">
                Start typing…
              </span>
            ) : (
              history.map((item, index) => (
                <span
                  key={`${index}-${item.code}`}
                  className={`shrink-0 rounded border px-2.5 py-1 font-mono text-sm ${
                    index === 0
                      ? "border-violet-600 bg-violet-600 font-bold text-white"
                      : index === 1
                        ? "border-sky-500 bg-sky-500 text-white"
                        : index === 2
                          ? "border-amber-500 bg-amber-500 text-white"
                          : "border-primary bg-primary/80 text-primary-content"
                  }`}
                >
                  {item.label}
                </span>
              ))
            )}
          </div>
          <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm text-base-content/60">
            <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-content">
              {history.length}
            </span>
            keys
          </span>
        </div>

        <div className="flex justify-start overflow-x-auto pb-1 min-[1025px]:justify-center">
          <div
            className="inline-flex select-none flex-col gap-1.5 rounded-2xl border border-base-content/10 bg-base-200 p-4 shadow-xl"
            aria-label={`Keyboard layout ${layout}% ${style} ${type}`}
          >
            {rows.map((row) => (
              <div key={row.id} className="flex items-start gap-1.5">
                {row.items.map((item, index) => {
                  if (item.kind === "spacer") {
                    return (
                      <div
                        key={index}
                        aria-hidden="true"
                        className="h-[50px] shrink-0"
                        style={{
                          width:
                            item.units !== undefined
                              ? `${unitPx(item.units)}px`
                              : `${item.px ?? 25}px`,
                        }}
                      />
                    );
                  }
                  if (item.kind === "empty") {
                    return (
                      <div
                        key={index}
                        aria-hidden="true"
                        className="h-[50px] shrink-0"
                        style={{ width: item.units === 0 ? 0 : `${unitPx(item.units)}px` }}
                      />
                    );
                  }

                  const def = item.key;
                  const count = counts.get(def.code) ?? 0;
                  const isActive = activeKeys.has(def.code);
                  const isChatter = chatterCodes.has(def.code);
                  return (
                    <div
                      key={def.code}
                      data-code={def.code}
                      title={def.code}
                      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-md border text-sm font-semibold transition-all duration-200 ${
                        isActive
                          ? "z-10 translate-y-[2px] scale-[0.98] border-primary bg-primary text-primary-content shadow-[inset_0_2px_5px_rgba(0,0,0,.2),0_0_10px_rgba(139,47,214,.45)]"
                          : count > 0
                            ? "border-emerald-400 bg-primary/15 text-base-content"
                            : "border-base-content/10 bg-base-100 text-base-content/65"
                      } ${isChatter ? "border-red-500 shadow-[0_0_10px_rgba(239,68,68,.45)]" : ""}`}
                      style={{
                        width: `${unitPx(def.units)}px`,
                        height: def.tall ? 106 : def.group === "mouse" ? 40 : 50,
                        marginTop: def.group === "mouse" ? 10 : undefined,
                        zIndex: def.tall ? 10 : undefined,
                      }}
                    >
                      {def.sub && (
                        <span className="absolute left-1 top-1 text-[10px] font-normal leading-none opacity-60">
                          {def.sub}
                        </span>
                      )}
                      <span className="z-[1]">{renderKeyLabel(def)}</span>
                      {count > 0 && !isActive && (
                        <span
                          aria-hidden="true"
                          className={`absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full ${
                            isChatter ? "bg-red-500" : "bg-emerald-400"
                          }`}
                        />
                      )}
                      <span
                        className={`absolute bottom-0.5 right-1 text-[10px] font-normal leading-none text-base-content/60 ${
                          count > 0 ? "opacity-70" : "opacity-0"
                        }`}
                      >
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <section
            aria-label="Stats"
            className="flex flex-col rounded-2xl border border-base-content/10 bg-base-200 p-3 shadow-sm"
          >
            <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold">
              <ChartBar className="size-4 text-primary" aria-hidden="true" />
              Stats
            </h2>
            <div className="grid grid-cols-2 gap-2 min-[521px]:grid-cols-3">
              {statCard("Active Keys", activeKeys.size, { tone: "highlight" })}
              {statCard("Total Presses", totalPresses)}
              {statCard(
                "Most Pressed",
                mostPressedCode
                  ? labelForKeyCode(
                      mostPressedCode,
                      undefined,
                      rowsByCode,
                      style
                    )
                  : "-"
              )}
              {statCard("Last Key Code", lastCode, { small: true })}
              {statCard("Est.Scan Rate", scanStats.rate)}
              {statCard("Last Interval", scanStats.interval, { small: true })}
              {statCard("Tested Keys", `${testedCount} / ${codes.length}`)}
              {statCard("Max Rollover(NKRO)", maxRollover, { tone: "highlight" })}
              {statCard("Chatter/Double", chatterCount, {
                tone: chatterCount > 0 ? "bad" : undefined,
              })}
              {statCard("Status", statusText, {
                small: true,
                tone: allTested
                  ? chatterCount > 0
                    ? "bad"
                    : "ok"
                  : undefined,
              })}
            </div>
          </section>

          <section
            aria-label="Performance Monitor"
            className="flex flex-col rounded-2xl border border-base-content/10 bg-base-200 p-3 shadow-sm"
          >
            <h2 className="mb-3 flex items-center gap-2 text-[15px] font-semibold">
              <Activity className="size-4 text-primary" aria-hidden="true" />
              Performance Monitor
            </h2>
            <div className="flex min-h-[180px] flex-1 flex-col overflow-hidden rounded-xl border border-primary/40 bg-base-100">
              <PerfChart timestampsRef={pressTimesRef} resetKey={resetKey} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
