import {
  Download,
  Lock,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { usePlayer } from "../context/PlayerContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { downloadProtectedFile, extractErrorMessage } from "../api/client";

function fmtSeconds(sec) {
  if (!sec || Number.isNaN(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function MiniPlayer() {
  const {
    currentTrack,
    queue,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    setVolume,
    toggleMute,
    closePlayer,
  } = usePlayer();
  const { isApproved } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (!currentTrack) return null;

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  const handleDownload = async () => {
    if (!isApproved) {
      showToast("Log in as an approved member to download audio.", "error");
      navigate("/login");
      return;
    }
    try {
      await downloadProtectedFile(
        `/recordings/${currentTrack.id}/download/`,
        `${currentTrack.title}.${currentTrack.file_extension || "wav"}`
      );
      showToast(`Downloading "${currentTrack.title}"…`);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 px-3 pb-3 pointer-events-none">
      <div className="pointer-events-auto max-w-5xl mx-auto rounded-2xl bg-[#09172b]/95 backdrop-blur-xl border border-[#c89b3c]/40 shadow-[0_16px_48px_rgba(9,23,43,0.45)] text-[#faf8f4] overflow-hidden">
        {/* Top thin seek bar for mobile & elegance */}
        <div
          className="h-1 w-full bg-white/15 cursor-pointer relative group"
          onClick={(e) => {
            if (!duration) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            seek(ratio * duration);
          }}
        >
          <div
            className="h-full bg-gradient-to-r from-[#c89b3c] to-[#ebd191] transition-all duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="px-4 py-2.5 flex items-center gap-3 sm:gap-5">
          {/* Cover & Info */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {currentTrack.cover_image_url ? (
              <img
                src={currentTrack.cover_image_url}
                alt={currentTrack.title}
                className="w-11 h-11 rounded-lg object-cover border border-[#c89b3c]/40 shrink-0"
              />
            ) : (
              <div className="w-11 h-11 rounded-lg bg-[#16335b] text-[#e0b85a] flex items-center justify-center shrink-0">
                <Music2 className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="font-semibold text-sm text-white truncate">
                {currentTrack.title}
              </div>
              <div className="text-[11px] text-[#e0b85a]/90 truncate flex items-center gap-2">
                <span>{currentTrack.composer || "Our Lady of Fatima Choir"}</span>
                {isPlaying && (
                  <span className="eq-bars inline-flex items-end gap-[2px] h-2.5" aria-hidden="true">
                    <span /><span /><span />
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Playback Controls */}
          <div className="flex flex-col items-center gap-1 shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <button
                onClick={prevTrack}
                disabled={queue.length <= 1}
                className="p-1.5 rounded-full text-white/75 hover:text-white disabled:opacity-30 cursor-pointer"
                aria-label="Previous track"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                onClick={togglePlay}
                className="w-9 h-9 rounded-full bg-[#c89b3c] hover:bg-[#e0b85a] text-[#09172b] flex items-center justify-center shadow transition cursor-pointer"
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 ml-0.5 fill-current" />}
              </button>
              <button
                onClick={nextTrack}
                disabled={queue.length <= 1}
                className="p-1.5 rounded-full text-white/75 hover:text-white disabled:opacity-30 cursor-pointer"
                aria-label="Next track"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-[10px] text-white/60 w-52">
              <span className="w-7 text-right tabular-nums">{fmtSeconds(currentTime)}</span>
              <input
                type="range"
                min={0}
                max={duration || 1}
                step={0.1}
                value={currentTime}
                onChange={(e) => seek(Number(e.target.value))}
                className="flex-1 accent-[#c89b3c] h-1 cursor-pointer"
                aria-label="Seek audio"
              />
              <span className="w-7 tabular-nums">{fmtSeconds(duration)}</span>
            </div>
          </div>

          {/* Volume + Download + Close */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <button
              onClick={toggleMute}
              className="text-white/75 hover:text-white cursor-pointer"
              aria-label="Toggle mute"
            >
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-16 accent-[#c89b3c] h-1 cursor-pointer"
              aria-label="Volume"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleDownload}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-[#e0b85a] cursor-pointer"
              title={isApproved ? "Download recording" : "Login to download"}
              aria-label="Download current track"
            >
              {isApproved ? <Download className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            </button>
            <button
              onClick={closePlayer}
              className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close player"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
