import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  FileMusic,
  Headphones,
  Play,
  Search,
  Users,
  Video,
  X,
} from "lucide-react";
import { api } from "../api/client";
import { usePlayer } from "../context/PlayerContext";
import { formatDate } from "../utils/format";

export function GlobalSearchModal({ open, onClose }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { playTrack } = usePlayer();

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery("");
      setResults(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setResults(null);
      return;
    }
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get("/search/", { params: { q: query.trim() } });
        setResults(res.data);
      } catch {
        setResults(null);
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [query, open]);

  if (!open) return null;

  const totalHits = results
    ? results.recordings.length +
      results.videos.length +
      results.music_notes.length +
      results.events.length +
      results.leaders.length
    : 0;

  const go = (path) => {
    onClose();
    navigate(path);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#09172b]/70 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white border border-[#e7e0d2] shadow-2xl overflow-hidden animate-modal-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#e7e0d2]">
          <Search className="w-5 h-5 text-[#c89b3c] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search songs, music notes, videos, events, or leaders…"
            className="flex-1 text-sm sm:text-base outline-none text-[#0f2544] placeholder:text-[#1e242b]/45"
          />
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#1e242b]/50 hover:text-[#0f2544] hover:bg-[#f3efe6] cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3">
          {query.trim().length < 2 ? (
            <div className="py-8 text-center text-xs text-[#1e242b]/55">
              Type at least 2 characters to search across the entire choir portal.
            </div>
          ) : loading ? (
            <div className="py-8 text-center text-xs text-[#1e242b]/55">Searching…</div>
          ) : totalHits === 0 ? (
            <div className="py-8 text-center text-sm text-[#1e242b]/60">
              No results matched <strong>“{query}”</strong>.
            </div>
          ) : (
            <div className="space-y-4 p-1">
              {results.recordings.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#a87e28] px-2 mb-1.5">
                    Audio Recordings
                  </div>
                  {results.recordings.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl hover:bg-[#faf8f4] transition"
                    >
                      <button
                        onClick={() => go("/music")}
                        className="flex items-center gap-3 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <Headphones className="w-4 h-4 text-[#0f2544] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#0f2544] truncate">{r.title}</div>
                          <div className="text-xs text-[#1e242b]/55 truncate">{r.composer || r.category_display}</div>
                        </div>
                      </button>
                      <button
                        onClick={() => {
                          playTrack(r, results.recordings);
                          onClose();
                        }}
                        className="btn-gold !py-1 !px-2.5 !text-xs shrink-0"
                      >
                        <Play className="w-3 h-3 fill-current" /> Play
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {results.music_notes.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#a87e28] px-2 mb-1.5">
                    Music Notes
                  </div>
                  {results.music_notes.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => go("/notes")}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#faf8f4] text-left cursor-pointer"
                    >
                      <FileMusic className="w-4 h-4 text-[#0f2544] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#0f2544] truncate">{n.title}</div>
                        <div className="text-xs text-[#1e242b]/55 truncate">
                          {n.notation_type_display} • {n.voice_part_display}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.videos.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#a87e28] px-2 mb-1.5">
                    Music Videos
                  </div>
                  {results.videos.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => go("/music?tab=videos")}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#faf8f4] text-left cursor-pointer"
                    >
                      <Video className="w-4 h-4 text-[#0f2544] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#0f2544] truncate">{v.title}</div>
                        <div className="text-xs text-[#1e242b]/55 truncate">{v.location || v.category_display}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.events.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#a87e28] px-2 mb-1.5">
                    Upcoming Events
                  </div>
                  {results.events.map((ev) => (
                    <button
                      key={ev.id}
                      onClick={() => go("/events")}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#faf8f4] text-left cursor-pointer"
                    >
                      <CalendarDays className="w-4 h-4 text-[#0f2544] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#0f2544] truncate">{ev.title}</div>
                        <div className="text-xs text-[#1e242b]/55 truncate">
                          {formatDate(ev.event_date)} • {ev.venue}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.leaders.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#a87e28] px-2 mb-1.5">
                    Choir Leaders
                  </div>
                  {results.leaders.map((l) => (
                    <button
                      key={l.id}
                      onClick={() => go("/leaders")}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-[#faf8f4] text-left cursor-pointer"
                    >
                      <Users className="w-4 h-4 text-[#0f2544] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#0f2544] truncate">{l.full_name}</div>
                        <div className="text-xs text-[#1e242b]/55 truncate">{l.title}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        <div className="px-4 py-2 bg-[#faf8f4] border-t border-[#e7e0d2] flex items-center justify-between text-[11px] text-[#1e242b]/55">
          <span>Quick navigation powered by Django REST API</span>
          <span>Press <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#d8ccb2]">Esc</kbd> to close</span>
        </div>
      </div>
    </div>
  );
}
