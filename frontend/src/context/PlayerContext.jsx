import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";

const PlayerContext = createContext(null);

export function PlayerProvider({ children }) {
  const navigate = useNavigate();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const audioRef = useRef(null);
  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);

  const currentTrack = currentIndex >= 0 ? queue[currentIndex] || null : null;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack?.audio_url) return;
    if (audio.src !== currentTrack.audio_url) {
      audio.src = currentTrack.audio_url;
      audio.load();
    }
    if (isPlaying) {
      audio.play().catch(() => setIsPlaying(false));
    }
  }, [currentTrack, isPlaying]);

  const playTrack = useCallback(
    (track, list = null) => {
      if (!authLoading && !isAuthenticated) {
        navigate("/login", {
          replace: false,
          state: { from: { pathname: window.location.pathname } },
        });
        return;
      }
      if (!track?.audio_url) return;
      if (currentTrack?.id === track.id) {
        setIsPlaying((prev) => {
          const audio = audioRef.current;
          if (audio) {
            if (prev) audio.pause();
            else audio.play().catch(() => {});
          }
          return !prev;
        });
        return;
      }
      const nextQueue = Array.isArray(list) && list.length > 0 ? list : [track];
      const idx = nextQueue.findIndex((t) => t.id === track.id);
      setQueue(nextQueue);
      setCurrentIndex(idx >= 0 ? idx : 0);
      setCurrentTime(0);
      setIsPlaying(true);
    },
    [authLoading, currentTrack, isAuthenticated, navigate]
  );

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  }, [isPlaying, currentTrack]);

  const nextTrack = useCallback(() => {
    if (queue.length <= 1) return;
    setCurrentIndex((i) => (i + 1) % queue.length);
    setCurrentTime(0);
    setIsPlaying(true);
  }, [queue.length]);

  const prevTrack = useCallback(() => {
    if (queue.length <= 1) return;
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      return;
    }
    setCurrentIndex((i) => (i - 1 + queue.length) % queue.length);
    setCurrentTime(0);
    setIsPlaying(true);
  }, [queue.length]);

  const seek = useCallback((time) => {
    const audio = audioRef.current;
    if (!audio || Number.isNaN(time)) return;
    audio.currentTime = time;
    setCurrentTime(time);
  }, []);

  const closePlayer = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
    }
    setIsPlaying(false);
    setCurrentIndex(-1);
    setQueue([]);
    setCurrentTime(0);
    setDuration(0);
  }, []);

  return (
    <PlayerContext.Provider
      value={{
        queue,
        currentTrack,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        playTrack,
        togglePlay,
        nextTrack,
        prevTrack,
        seek,
        setVolume,
        toggleMute: () => setIsMuted((m) => !m),
        closePlayer,
      }}
    >
      {children}
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={() => {
          if (queue.length > 1) nextTrack();
          else setIsPlaying(false);
        }}
        preload="metadata"
      />
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}
