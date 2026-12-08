"use client";

import type { MouseEvent } from "react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Maximize,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

type VideoPlayerProps = {
  src: string;
  poster?: string;
  className?: string;
};

export function VideoPlayer({ src, poster, className }: VideoPlayerProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);

  const togglePlay = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => setPlaying(false));
    else el.pause();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onTime = () => {
      if (!el.duration) setProgress(0);
      else setProgress((el.currentTime / el.duration) * 100);
    };
    const onMeta = () => setDuration(el.duration || 0);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("loadedmetadata", onMeta);
    return () => {
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("loadedmetadata", onMeta);
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.volume = volume;
    el.muted = muted;
  }, [volume, muted]);

  const scrub = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      const el = ref.current;
      if (!el || !duration) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = Math.min(Math.max(e.clientX - rect.left, 0), rect.width);
      el.currentTime = (x / rect.width) * duration;
    },
    [duration],
  );

  const fullscreen = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.parentElement?.requestFullscreen?.();
  }, []);

  const fmt = useMemo(() => {
    const cur = duration ? (progress / 100) * duration : 0;
    const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
    const m1 = Math.floor(cur / 60);
    const s1 = Math.floor(cur % 60);
    const m2 = Math.floor(duration / 60);
    const s2 = Math.floor(duration % 60);
    return `${pad(m1)}:${pad(s1)} / ${pad(m2)}:${pad(s2)}`;
  }, [progress, duration]);

  return (
    <div
      className={cn(
        "overflow-hidden rounded-card border border-slate-800 bg-black shadow-lg",
        className,
      )}
    >
      <div className="relative aspect-video w-full bg-navy-900">
        <video
          ref={ref}
          src={src}
          poster={poster}
          className="h-full w-full object-contain"
          playsInline
        />
      </div>
      <div className="flex flex-col gap-3 border-t border-slate-800 bg-navy-900 px-4 py-3 text-slate-100">
        <div
          role="slider"
          tabIndex={0}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress)}
          className="group relative h-2 cursor-pointer rounded-full bg-slate-700"
          onClick={scrub}
          onKeyDown={(e) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            const el = ref.current;
            if (!el) return;
            const delta = e.key === "ArrowLeft" ? -5 : 5;
            el.currentTime = Math.max(
              0,
              Math.min(el.duration || 0, el.currentTime + delta),
            );
          }}
        >
          <div
            className="absolute left-0 top-0 h-full rounded-full bg-indigo-500 transition-[width]"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="text-white hover:bg-white/10"
            onClick={togglePlay}
          >
            {playing ? (
              <Pause className="h-5 w-5" />
            ) : (
              <Play className="h-5 w-5" />
            )}
          </Button>
          <span className="text-xs tabular-nums text-slate-400">{fmt}</span>
          <div className="ml-auto flex items-center gap-1">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="text-white hover:bg-white/10"
              onClick={() => setMuted((m) => !m)}
            >
              {muted ? (
                <VolumeX className="h-5 w-5" />
              ) : (
                <Volume2 className="h-5 w-5" />
              )}
            </Button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                setMuted(false);
                setVolume(Number(e.target.value));
              }}
              className="hidden w-24 sm:block accent-indigo-500"
              aria-label="Volume"
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="text-white hover:bg-white/10"
              onClick={() => void fullscreen()}
            >
              <Maximize className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
