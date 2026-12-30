import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  Clock,
  Download,
  FileMusic,
  Headphones,
  Image as ImageIcon,
  MapPin,
  Music2,
  Pause,
  Play,
  Users,
  Video,
} from "lucide-react";
import { api, unwrapResults } from "../api/client";
import { formatDate, formatTime } from "../utils/format";
import { getNextPractice } from "../utils/schedule";
import { useAuth } from "../context/AuthContext";
import { usePlayer } from "../context/PlayerContext";
import { BookmarkButton } from "../components/BookmarkButton";

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const { currentTrack, isPlaying, playTrack } = usePlayer();
  const [stats, setStats] = useState(null);
  const [events, setEvents] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [leaders, setLeaders] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [heroImageIndex, setHeroImageIndex] = useState(0);
  const [sectionImageIndex, setSectionImageIndex] = useState(0);
  const [choirImages, setChoirImages] = useState([]);

  const heroImages = [
    "/images/choir-hero-1.jpg",
    "/images/choir-hero-2.jpg",
    "/images/choir-hero-3.jpg",
  ];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroImageIndex((index) => (index + 1) % heroImages.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [heroImages.length]);

  const sectionImages =
    choirImages.length > 0 ? choirImages : heroImages;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSectionImageIndex((index) => (index + 1) % sectionImages.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [sectionImages.length]);

  const rotatingBackground = (
    <>
      {sectionImages.map((image, index) => (
        <div
          key={image}
          className={`absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ${
            index === sectionImageIndex ? "opacity-22" : "opacity-0"
          }`}
          style={{ backgroundImage: `url("${image}")` }}
          aria-hidden="true"
        />
      ))}
      <div className="absolute inset-0 bg-[#faf8f4]/88" aria-hidden="true" />
    </>
  );

  useEffect(() => {
    Promise.all([
      api.get("/stats/"),
      api.get("/events/?upcoming=true"),
      api.get("/practice-schedules/"),
      api.get("/leaders/?current=true"),
      api.get("/recordings/"),
      api.get("/images/"),
    ])
      .then(([stRes, evRes, scRes, ldRes, recRes, imgRes]) => {
        setStats(stRes.data);
        setEvents(unwrapResults(evRes.data).slice(0, 3));
        setSchedules(unwrapResults(scRes.data));
        setLeaders(unwrapResults(ldRes.data).slice(0, 4));
        setRecordings(unwrapResults(recRes.data).slice(0, 4));
        setChoirImages(unwrapResults(imgRes.data).map((image) => image.image_url).filter(Boolean));
      })
      .catch(() => {});
  }, []);

  const nextPractice = useMemo(() => getNextPractice(schedules), [schedules]);
  const featuredTrack = recordings[0] || null;
  const isFeaturedPlaying = featuredTrack && currentTrack?.id === featuredTrack.id && isPlaying;

  return (
    <div>
      {/* Elevated Split Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#09172b] via-[#0f2544] to-[#1a3a66] text-[#faf8f4]">
        {heroImages.map((image, index) => (
          <div
            key={image}
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-1000 ${
              index === heroImageIndex ? "opacity-30" : "opacity-0"
            }`}
            style={{ backgroundImage: `url("${image}")` }}
            aria-hidden="true"
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-r from-[#09172b]/95 via-[#0f2544]/88 to-[#09172b]/75" />
        <div
          className="absolute inset-0 opacity-[0.12] pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at 18% 22%, #e0b85a 0%, transparent 45%), radial-gradient(circle at 82% 72%, #c89b3c 0%, transparent 42%)",
          }}
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 animate-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#c89b3c]/18 border border-[#c89b3c]/40 px-3.5 py-1 text-xs font-semibold tracking-wider uppercase text-[#e0b85a] mb-5">
                <Music2 className="w-3.5 h-3.5" />
                Taita Taveta University Catholic Choir
              </div>
              <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.04] tracking-tight text-white">
                Sacred Song, One Heart, One Voice.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#faf8f4]/80 leading-relaxed max-w-2xl">
                The official digital home of Our Lady of Fatima Choir — stream
                and download recorded songs, filmed music videos, sheet music,
                choir photos, practice schedules, and serving leaders.
              </p>
              <div className="mt-8 flex flex-wrap gap-3.5">
                {isAuthenticated ? (
                  <Link to="/portal" className="btn-gold !py-3 !px-6">
                    <Download className="w-4 h-4" /> Open Member Hub
                  </Link>
                ) : (
                  <Link to="/register" className="btn-gold !py-3 !px-6">
                    Join the Choir <ArrowRight className="w-4 h-4" />
                  </Link>
                )}
                {isAuthenticated && (
                  <Link
                    to="/music"
                    className="btn-outline !bg-white/10 !text-white !border-white/25 hover:!bg-white/15 !py-3 !px-6"
                  >
                    <Play className="w-4 h-4 text-[#e0b85a]" /> Listen &amp; Watch
                  </Link>
                )}
              </div>

              <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: "Members", value: stats?.members_count ?? "—", icon: Users },
                  { label: "Recordings", value: stats?.recordings_count ?? "—", icon: Headphones },
                  { label: "Music Notes", value: stats?.music_notes_count ?? "—", icon: FileMusic },
                  { label: "Videos & Photos", value: stats ? stats.videos_count + stats.images_count : "—", icon: ImageIcon },
                ].map(({ label, value, icon: Icon }) => (
                  <div
                    key={label}
                    className="rounded-xl bg-white/8 border border-white/15 backdrop-blur-sm p-3.5"
                  >
                    <Icon className="w-4 h-4 text-[#e0b85a] mb-1.5" />
                    <div className="font-display text-3xl font-bold text-white leading-none">
                      {value}
                    </div>
                    <div className="text-[11px] text-[#faf8f4]/70 mt-1">{label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Showcase Panel: Next Practice + Featured Track */}
            <div className="lg:col-span-5 space-y-4 animate-fade-up">
              {nextPractice && (
                <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-[#c89b3c]/35 p-5 shadow-xl">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#e0b85a] font-bold">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Next Choir Practice
                    </span>
                    <span className="badge bg-[#c89b3c] text-[#09172b]">
                      {nextPractice.countdown}
                    </span>
                  </div>
                  <h2 className="font-display text-3xl font-bold text-white leading-snug">
                    {nextPractice.slot.day_display} • {formatTime(nextPractice.slot.start_time)}
                  </h2>
                  <p className="text-sm text-[#faf8f4]/80 mt-1">
                    {nextPractice.slot.focus}
                  </p>
                  <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-[#faf8f4]/75">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#e0b85a]" />
                      {nextPractice.slot.venue}
                    </span>
                    <Link to="/events" className="text-[#e0b85a] font-semibold hover:underline">
                      Full Schedule →
                    </Link>
                  </div>
                </div>
              )}

              {featuredTrack && (
                <div className="rounded-2xl bg-[#09172b]/70 backdrop-blur-md border border-white/15 p-5 shadow-xl">
                  <div className="text-[11px] uppercase tracking-[0.16em] text-[#e0b85a] font-bold mb-3">
                    Now Featured • Audio Preview
                  </div>
                  <div className="flex items-center gap-4">
                    {featuredTrack.cover_image_url ? (
                      <img
                        src={featuredTrack.cover_image_url}
                        alt={featuredTrack.title}
                        className="w-16 h-16 rounded-xl object-cover border border-[#c89b3c]/50 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-[#16335b] text-[#e0b85a] flex items-center justify-center shrink-0">
                        <Music2 className="w-7 h-7" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display text-2xl font-bold text-white truncate">
                        {featuredTrack.title}
                      </h3>
                      <p className="text-xs text-[#faf8f4]/70 truncate">
                        {featuredTrack.composer || "Our Lady of Fatima Choir"}
                        {featuredTrack.duration ? ` • ${featuredTrack.duration}` : ""}
                      </p>
                    </div>
                    <button
                      onClick={() => playTrack(featuredTrack, recordings)}
                      className="w-12 h-12 rounded-full bg-[#c89b3c] hover:bg-[#e0b85a] text-[#09172b] flex items-center justify-center shadow-lg transition shrink-0 cursor-pointer"
                      aria-label={isFeaturedPlaying ? "Pause featured track" : "Play featured track"}
                    >
                      {isFeaturedPlaying ? (
                        <Pause className="w-5 h-5 fill-current" />
                      ) : (
                        <Play className="w-5 h-5 ml-0.5 fill-current" />
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Practice Schedule Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
        {rotatingBackground}
        <div className="choir-card p-6 sm:p-8 relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-[#a87e28] font-bold mb-1">
                Weekly Rehearsal Times
              </div>
              <h2 className="font-display text-3xl font-bold text-[#0f2544]">
                Choir Practice Schedule
              </h2>
            </div>
            {isAuthenticated && (
              <Link
                to="/events"
                className="text-sm font-semibold text-[#0f2544] hover:text-[#a87e28] inline-flex items-center gap-1"
              >
                View full calendar &amp; notices <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {schedules.map((slot) => {
              const isNext = nextPractice?.slot?.id === slot.id;
              return (
                <div
                  key={slot.id}
                  className={`rounded-xl p-4 flex flex-col justify-between border transition ${
                    isNext
                      ? "bg-[#0f2544] text-[#faf8f4] border-[#c89b3c]"
                      : "bg-[#faf8f4] text-[#1e242b] border-[#e7e0d2]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span
                        className={`badge ${
                          isNext
                            ? "bg-[#c89b3c] text-[#09172b]"
                            : "bg-[#0f2544] text-[#e0b85a]"
                        }`}
                      >
                        {slot.day_display}
                      </span>
                      {isNext && (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#e0b85a]">
                          Up Next
                        </span>
                      )}
                    </div>
                    <div
                      className={`flex items-center gap-1.5 text-sm font-semibold ${
                        isNext ? "text-white" : "text-[#0f2544]"
                      }`}
                    >
                      <Clock className="w-4 h-4 text-[#c89b3c] shrink-0" />
                      {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                    </div>
                    <p
                      className={`text-xs font-medium mt-2 ${
                        isNext ? "text-[#faf8f4]/85" : "text-[#1e242b]/80"
                      }`}
                    >
                      {slot.focus}
                    </p>
                  </div>
                  <div
                    className={`mt-3 pt-3 border-t text-xs flex items-center gap-1.5 ${
                      isNext
                        ? "border-white/15 text-[#faf8f4]/75"
                        : "border-[#e7e0d2] text-[#1e242b]/65"
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#c89b3c] shrink-0" />
                    <span className="truncate">{slot.venue}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Portal Feature Tiles */}
      {isAuthenticated && (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="text-xs uppercase tracking-[0.18em] text-[#a87e28] font-bold mb-1.5">
            Member Downloads &amp; Training
          </div>
          <h2 className="font-display text-4xl font-bold text-[#0f2544]">
            Everything Your Choir Needs
          </h2>
          <p className="text-sm text-[#1e242b]/70 mt-2">
            Log in as an approved member to download sheet music, save favorites,
            RSVP for upcoming Masses, and play audio seamlessly while browsing.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { to: "/notes", icon: FileMusic, title: "Music Notes", desc: "Staff notation, tonic sol-fa, live preview & trainer tips." },
            { to: "/music", icon: Headphones, title: "Audio Studio", desc: "Stream continuously with our persistent mini audio player." },
            { to: "/music?tab=videos", icon: Video, title: "Music Videos", desc: "Watch official shoots, live Mass performances & reels." },
            { to: "/gallery", icon: ImageIcon, title: "Choir Images", desc: "Browse albums with keyboard lightbox & high-res downloads." },
          ].map(({ to, icon: Icon, title, desc }) => (
            <Link key={title} to={to} className="choir-card p-6 group hover:-translate-y-0.5">
              <div className="w-11 h-11 rounded-xl bg-[#0f2544] text-[#e0b85a] flex items-center justify-center mb-4 group-hover:bg-[#c89b3c] group-hover:text-[#09172b] transition">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="font-display text-2xl font-bold text-[#0f2544] mb-1.5">
                {title}
              </h3>
              <p className="text-sm text-[#1e242b]/70 leading-relaxed">{desc}</p>
            </Link>
          ))}
        </div>
      </section>
      )}

      {/* Featured Recordings + Upcoming Events */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 mt-16 grid grid-cols-1 lg:grid-cols-5 gap-8 overflow-hidden rounded-2xl">
        {rotatingBackground}
        <div className="lg:col-span-3 relative z-10">
          <div className="flex items-end justify-between mb-5">
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-[#a87e28] font-bold mb-1">
                From Our Choir Studio
              </div>
              <h2 className="font-display text-3xl font-bold text-[#0f2544]">
                Featured Recordings
              </h2>
            </div>
            {isAuthenticated && (
              <Link to="/music" className="text-sm font-semibold text-[#0f2544] hover:text-[#a87e28]">
                Open library →
              </Link>
            )}
          </div>
          <div className="space-y-3">
            {recordings.map((rec) => {
              const active = currentTrack?.id === rec.id && isPlaying;
              return (
                <div
                  key={rec.id}
                  className={`choir-card p-3.5 flex items-center gap-4 ${
                    currentTrack?.id === rec.id ? "!border-[#c89b3c] bg-[#fffdf8]" : ""
                  }`}
                >
                  <button
                    onClick={() => playTrack(rec, recordings)}
                    className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 group cursor-pointer bg-[#0f2544]"
                    aria-label={active ? `Pause ${rec.title}` : `Play ${rec.title}`}
                  >
                    {rec.cover_image_url && (
                      <img
                        src={rec.cover_image_url}
                        alt={rec.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition"
                      />
                    )}
                    <div className="absolute inset-0 bg-[#09172b]/45 flex items-center justify-center group-hover:bg-[#09172b]/30 transition">
                      <div className="w-9 h-9 rounded-full bg-[#c89b3c] text-[#09172b] flex items-center justify-center shadow">
                        {active ? (
                          <Pause className="w-4 h-4 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 ml-0.5 fill-current" />
                        )}
                      </div>
                    </div>
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-xl font-bold text-[#0f2544] truncate">
                        {rec.title}
                      </h3>
                      <span className="badge bg-[#f3efe6] text-[#0f2544]">
                        {rec.category_display}
                      </span>
                    </div>
                    <p className="text-xs text-[#1e242b]/65 truncate mt-0.5">
                      {rec.composer || "Our Lady of Fatima Choir"} • {rec.voice_focus_display}
                      {rec.duration ? ` • ${rec.duration}` : ""}
                    </p>
                  </div>
                  <BookmarkButton itemType="recording" objectId={rec.id} label={rec.title} />
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 relative z-10">
          <div className="flex items-end justify-between mb-5">
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-[#a87e28] font-bold mb-1">
                Noticeboard
              </div>
              <h2 className="font-display text-3xl font-bold text-[#0f2544]">
                Upcoming Events
              </h2>
            </div>
            {isAuthenticated && (
              <Link to="/events" className="text-sm font-semibold text-[#0f2544] hover:text-[#a87e28]">
                All events →
              </Link>
            )}
          </div>
          <div className="space-y-4">
            {events.map((ev) => (
              <div key={ev.id} className="choir-card p-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="badge bg-[#c89b3c]/18 text-[#7a5a14]">
                    {ev.category_display}
                  </span>
                  <a
                    href={`/api/events/${ev.id}/ics/`}
                    className="text-[11px] font-semibold text-[#0f2544] hover:text-[#a87e28] inline-flex items-center gap-1"
                    title="Add to calendar (.ics)"
                  >
                    <CalendarPlus className="w-3.5 h-3.5 text-[#c89b3c]" /> Save
                  </a>
                </div>
                <h3 className="font-display text-2xl font-bold text-[#0f2544] leading-snug">
                  {ev.title}
                </h3>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#1e242b]/70">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5 text-[#c89b3c]" />
                    {formatDate(ev.event_date)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#c89b3c]" />
                    {ev.venue}
                  </span>
                </div>
                <p className="text-xs text-[#1e242b]/75 mt-2 line-clamp-2 leading-relaxed">
                  {ev.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Serving Leaders Preview */}
      {leaders.length > 0 && (
        <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 mt-16 overflow-hidden rounded-2xl">
          {rotatingBackground}
          <div className="flex items-end justify-between mb-6">
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-[#a87e28] font-bold mb-1">
                Stewardship
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0f2544]">
                Serving Choir Leaders
              </h2>
            </div>
            {isAuthenticated && (
              <Link to="/leaders" className="text-sm font-semibold text-[#0f2544] hover:text-[#a87e28]">
                Meet all leaders →
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 relative z-10">
            {leaders.map((leader) => (
              <div key={leader.id} className="choir-card p-5 text-center hover:-translate-y-0.5">
                {leader.photo_url ? (
                  <img
                    src={leader.photo_url}
                    alt={leader.full_name}
                    className="w-20 h-20 rounded-full object-cover mx-auto mb-3.5 border-2 border-[#c89b3c]"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#0f2544] to-[#1e4478] text-[#e0b85a] flex items-center justify-center mx-auto mb-3.5 font-display text-2xl font-bold border-2 border-[#c89b3c]/70">
                    {leader.full_name
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                )}
                <h3 className="font-display text-xl font-bold text-[#0f2544]">
                  {leader.full_name}
                </h3>
                <div className="text-xs font-semibold text-[#a87e28] mt-0.5">
                  {leader.title}
                </div>
                <div className="text-[11px] text-[#1e242b]/55 mt-1">
                  {leader.term} {leader.voice_part ? `• ${leader.voice_part}` : ""}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
