import { RefreshCw, ChevronDown, Check } from "lucide-react";
import { useState, useRef, useEffect } from "react";

const INTERVAL_OPTIONS = [
  { label: "Every 5 min", ms: 5 * 60 * 1000 },
  { label: "Every 15 min", ms: 15 * 60 * 1000 },
  { label: "Every 1 hour", ms: 60 * 60 * 1000 },
  { label: "Every 24 hours", ms: 24 * 60 * 60 * 1000 },
];

export function SplitRefresh({
  loading,
  onRefresh,
  isDark,
}: {
  loading: boolean;
  onRefresh: () => void;
  isDark: boolean;
}) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedIntervalMs, setSelectedIntervalMs] = useState<number | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (loading) {
      setIsSpinning(true);
      return undefined;
    }
    const t = setTimeout(() => setIsSpinning(false), 600);
    return () => clearTimeout(t);
  }, [loading]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (selectedIntervalMs === null) return undefined;
    const t = setInterval(() => {
      onRefresh();
    }, selectedIntervalMs);
    return () => clearInterval(t);
  }, [selectedIntervalMs, onRefresh]);

  return (
    <div className="relative" ref={dropdownRef}>
      <div
        className="flex items-center rounded-[6px] overflow-hidden h-[26px] text-[12px]"
        style={{
          backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "#F0F1F2",
          color: isDark ? "#c8c9cc" : "#4b5563",
        }}
      >
        <button
          onClick={onRefresh}
          disabled={loading}
          className="flex items-center gap-1 px-2 h-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSpinning ? "animate-spin" : ""}`} />
          Refresh
        </button>
        <div
          className="w-px h-4 shrink-0"
          style={{ backgroundColor: isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)" }}
        />
        <button
          onClick={() => setDropdownOpen((o) => !o)}
          className="flex items-center justify-center px-1.5 h-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {dropdownOpen && (
        <div className="absolute right-0 top-[30px] w-48 rounded-md border shadow-md bg-popover text-popover-foreground py-1 z-50 text-sm">
          <div className="px-2 py-1.5 flex items-center justify-between border-b mb-1">
            <span className="font-medium text-xs">Auto-refresh</span>
            <button
              className="text-xs text-blue-500 hover:underline"
              onClick={() => {
                setSelectedIntervalMs(null);
                setDropdownOpen(false);
              }}
            >
              Off
            </button>
          </div>
          {INTERVAL_OPTIONS.map((opt) => (
            <button
              key={opt.ms}
              className="w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-muted transition-colors"
              onClick={() => {
                setSelectedIntervalMs(opt.ms);
                setDropdownOpen(false);
              }}
            >
              {opt.label}
              {selectedIntervalMs === opt.ms && <Check className="w-4 h-4 text-blue-500" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function SimpleRefresh({
  loading,
  onRefresh,
  isDark,
}: {
  loading: boolean;
  onRefresh: () => void;
  isDark: boolean;
}) {
  const [isSpinning, setIsSpinning] = useState(false);

  useEffect(() => {
    if (loading) {
      setIsSpinning(true);
      return undefined;
    }
    const t = setTimeout(() => setIsSpinning(false), 600);
    return () => clearTimeout(t);
  }, [loading]);

  return (
    <button
      onClick={onRefresh}
      disabled={loading}
      className="flex items-center gap-1 px-2 h-[26px] rounded-[6px] text-[12px] hover:bg-black/5 dark:hover:bg-white/10 transition-colors disabled:opacity-50"
      style={{
        backgroundColor: isDark ? "rgba(255,255,255,0.1)" : "#F0F1F2",
        color: isDark ? "#c8c9cc" : "#4b5563",
      }}
    >
      <RefreshCw className={`w-3.5 h-3.5 ${isSpinning ? "animate-spin" : ""}`} />
      Refresh
    </button>
  );
}
