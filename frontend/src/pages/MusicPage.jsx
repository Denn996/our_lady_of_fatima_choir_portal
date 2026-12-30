import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Download,
  ExternalLink,
  Headphones,
  ListMusic,
  Lock,
  Music2,
  Pause,
  Play,
  Search,
  Video,
  X,
} from "lucide-react";
import {
  api,
  downloadProtectedFile,
  extractErrorMessage,
  unwrapResults,
} from "../api/client";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { BookmarkButton } from "../components/BookmarkButton";
import { CardSkeletonGrid, MediaTileSkeleton } from "../components/Skeletons";
import { useAuth } from "../context/AuthContext";
import { usePlayer } from "../context/PlayerContext";
import { useToast } from "../context/ToastContext";
import { formatBytes, formatDate, getYoutubeEmbedUrl } from "../utils/format";

const REC_CATEGORIES = [
  { value: "", label: "All Categories" },
  { value: "entrance", label: "Entrance" },
  { value: "mass_parts", label: "Mass Parts" },
  { value: "offertory", label: "Offertory" },
  { value: "communion", label: "Communion" },
  { value: "marian", label: "Marian" },
  { value: "thanksgiving", label: "Thanksgiving" },
  { value: "concert", label: "Concert" },
];

export function MusicPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "videos" ? "videos" : "recordings";
  const [tab, setTab] = useState(initialTab);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [voiceFocus, setVoiceFocus] = useState("");
  const [recordings, setRecordings] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeVideo, setActiveVideo] = useState(null);

  const { isAuthenticated, isApproved } = useAuth();
  const { currentTrack, isPlaying, playTrack } = usePlayer();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handlePlayVideo = (video) => {
    if (!isAuthenticated) {
      navigate("/login", {
        state: { from: { pathname: window.location.pathname } },
      });
      return;
    }
    setActiveVideo(video);
  };

  const fetchMedia = async (query = search, cat = category, vf = voiceFocus) => {
    setLoading(true);
    try {
      const recParams = {};
      if (query) recParams.search = query;
      if (cat) recParams.category = cat;
      if (vf) recParams.voice_focus = vf;

      const vidParams = {};
      if (query) vidParams.search = query;

      const [recRes, vidRes] = await Promise.all([
        api.get("/recordings/", { params: recParams }),
        api.get("/videos/", { params: vidParams }),
      ]);
      setRecordings(unwrapResults(recRes.data));
      setVideos(unwrapResults(vidRes.data));
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMedia();
  }, [category, voiceFocus]);

  const switchTab = (next) => {
    setTab(next);
    setSearchParams(next === "videos" ? { tab: "videos" } : {});
  };

  const handleDownload = async (endpoint, filename, label) => {
    if (!isApproved) {
      showToast("Please log in as an approved choir member to download.", "error");
      navigate("/login");
      return;
    }
    try {
      await downloadProtectedFile(endpoint, filename);
      showToast(`Downloading "${label}"…`);
      fetchMedia();
    } catch (err) {
      showToast(extractErrorMessage(err, "Download failed."), "error");
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Audio & Video Studio"
        title="Recordings & Music Videos"
        subtitle="Play songs continuously in the floating audio player as you browse the portal. Log in as an approved choir member to download full files."
        actions={
          tab === "recordings" &&
          recordings.length > 0 && (
            <button
              onClick={() => playTrack(recordings[0], recordings)}
              className="btn-gold"
            >
              <ListMusic className="w-4 h-4" /> Play All ({recordings.length})
            </button>
          )
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div className="inline-flex rounded-xl bg-[#f3efe6] p-1 border border-[#e7e0d2] w-fit">
            <button
              onClick={() => switchTab("recordings")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer ${
                tab === "recordings"
                  ? "bg-[#0f2544] text-[#e0b85a] shadow-sm"
                  : "text-[#0f2544]/75 hover:text-[#0f2544]"
              }`}
            >
              <Headphones className="w-4 h-4" /> Recordings ({recordings.length})
            </button>
            <button
              onClick={() => switchTab("videos")}
              className={`px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer ${
                tab === "videos"
                  ? "bg-[#0f2544] text-[#e0b85a] shadow-sm"
                  : "text-[#0f2544]/75 hover:text-[#0f2544]"
              }`}
            >
              <Video className="w-4 h-4" /> Videos ({videos.length})
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchMedia(search);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="relative flex-1 min-w-[210px]">
              <Search className="w-4 h-4 text-[#1e242b]/40 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, composer, location…"
                className="input-field !pl-9"
              />
            </div>
            {tab === "recordings" && (
              <select
                value={voiceFocus}
                onChange={(e) => setVoiceFocus(e.target.value)}
                className="input-field !w-40"
              >
                <option value="">All Voices</option>
                <option value="all">Full SATB</option>
                <option value="soprano">Soprano</option>
                <option value="alto">Alto</option>
                <option value="tenor">Tenor</option>
                <option value="bass">Bass</option>
                <option value="instrumental">Instrumental</option>
              </select>
            )}
            <button type="submit" className="btn-primary !py-2.5">
              Search
            </button>
          </form>
        </div>

        {/* Category Filter Chips for Recordings */}
        {tab === "recordings" && (
          <div className="flex flex-wrap gap-2 mb-7">
            {REC_CATEGORIES.map((c) => (
              <button
                key={c.value}
                onClick={() => setCategory(c.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  category === c.value
                    ? "bg-[#0f2544] text-[#e0b85a]"
                    : "bg-white border border-[#e7e0d2] text-[#0f2544]/80 hover:border-[#c89b3c]"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}

        {loading ? (
          tab === "recordings" ? (
            <CardSkeletonGrid count={4} cols="grid-cols-1 md:grid-cols-2" />
          ) : (
            <MediaTileSkeleton count={6} />
          )
        ) : tab === "recordings" ? (
          recordings.length === 0 ? (
            <EmptyState
              icon={Headphones}
              title="No recordings found"
              description="Try clearing your search or category filter to view all choir recordings."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {recordings.map((rec) => {
                const isCurrent = currentTrack?.id === rec.id;
                const active = isCurrent && isPlaying;
                return (
                  <article
                    key={rec.id}
                    className={`choir-card p-5 flex flex-col justify-between gap-4 ${
                      isCurrent ? "!border-[#c89b3c] bg-[#fffdf8]" : ""
                    }`}
                  >
                    <div className="flex gap-4 items-start">
                      <button
                        onClick={() => playTrack(rec, recordings)}
                        className="relative w-22 h-22 rounded-xl overflow-hidden shrink-0 group cursor-pointer bg-[#0f2544]"
                        aria-label={active ? `Pause ${rec.title}` : `Play ${rec.title}`}
                      >
                        {rec.cover_image_url ? (
                          <img
                            src={rec.cover_image_url}
                            alt={rec.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#e0b85a]">
                            <Music2 className="w-8 h-8" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-[#09172b]/40 flex items-center justify-center group-hover:bg-[#09172b]/25 transition">
                          <div className="w-10 h-10 rounded-full bg-[#c89b3c] text-[#09172b] flex items-center justify-center shadow-lg">
                            {active ? (
                              <Pause className="w-4 h-4 fill-current" />
                            ) : (
                              <Play className="w-4 h-4 ml-0.5 fill-current" />
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                          <span className="badge bg-[#f3efe6] text-[#0f2544]">
                            {rec.category_display}
                          </span>
                          <span className="badge bg-[#c89b3c]/18 text-[#7a5a14]">
                            {rec.voice_focus_display}
                          </span>
                          {active && (
                            <span className="badge bg-[#0f2544] text-[#e0b85a]">
                              Playing
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-2xl font-bold text-[#0f2544] leading-snug">
                          {rec.title}
                        </h3>
                        <p className="text-xs text-[#1e242b]/65 mt-0.5">
                          {rec.composer || "Our Lady of Fatima Choir"}
                          {rec.duration ? ` • ${rec.duration}` : ""}
                          {rec.file_size ? ` • ${formatBytes(rec.file_size)}` : ""}
                        </p>
                      </div>

                      <BookmarkButton
                        itemType="recording"
                        objectId={rec.id}
                        label={rec.title}
                      />
                    </div>

                    {rec.lyrics_or_notes && (
                      <p className="text-xs text-[#1e242b]/75 leading-relaxed bg-[#faf8f4] border border-[#e7e0d2] rounded-xl p-3">
                        {rec.lyrics_or_notes}
                      </p>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#e7e0d2] text-xs">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => playTrack(rec, recordings)}
                          className="font-semibold text-[#0f2544] hover:text-[#a87e28] inline-flex items-center gap-1 cursor-pointer"
                        >
                          {active ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          {active ? "Pause" : "Play Track"}
                        </button>
                        <span className="text-[#1e242b]/50">
                          {rec.download_count} download{rec.download_count === 1 ? "" : "s"}
                        </span>
                      </div>
                      <button
                        onClick={() =>
                          handleDownload(
                            `/recordings/${rec.id}/download/`,
                            `${rec.title}.${rec.file_extension || "wav"}`,
                            rec.title
                          )
                        }
                        className={isApproved ? "btn-primary !py-1.5 !px-3 !text-xs" : "btn-outline !py-1.5 !px-3 !text-xs"}
                      >
                        {isApproved ? <Download className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                        {isApproved ? "Download" : "Login"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : videos.length === 0 ? (
          <EmptyState
            icon={Video}
            title="No music videos found"
            description="No filmed performances matched your search yet."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {videos.map((vid) => (
              <article key={vid.id} className="choir-card overflow-hidden flex flex-col">
                <div className="relative aspect-video w-full bg-[#09172b] group overflow-hidden">
                  <button
                    onClick={() => handlePlayVideo(vid)}
                    className="w-full h-full cursor-pointer block"
                    aria-label={`Play ${vid.title}`}
                  >
                    {vid.thumbnail_url ? (
                      <img
                        src={vid.thumbnail_url}
                        alt={vid.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#e0b85a]">
                        <Video className="w-12 h-12 opacity-60" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-[#09172b]/35 flex items-center justify-center group-hover:bg-[#09172b]/20 transition">
                      <div className="w-14 h-14 rounded-full bg-[#c89b3c] text-[#09172b] flex items-center justify-center shadow-lg">
                        <Play className="w-6 h-6 ml-0.5 fill-current" />
                      </div>
                    </div>
                  </button>
                  <span className="badge absolute top-3 left-3 bg-[#09172b]/85 text-[#e0b85a]">
                    {vid.category_display}
                  </span>
                  <div className="absolute top-3 right-3">
                    <BookmarkButton
                      itemType="video"
                      objectId={vid.id}
                      label={vid.title}
                      className="!bg-white/90 backdrop-blur"
                    />
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="font-display text-2xl font-bold text-[#0f2544] leading-snug">
                      {vid.title}
                    </h3>
                    <p className="text-xs text-[#1e242b]/60 mt-1">
                      {vid.location || "TTU Choir"}
                      {vid.shoot_date ? ` • ${formatDate(vid.shoot_date)}` : ""}
                    </p>
                    {vid.description && (
                      <p className="text-xs text-[#1e242b]/75 mt-2 line-clamp-3 leading-relaxed">
                        {vid.description}
                      </p>
                    )}
                  </div>
                  <div className="pt-3 border-t border-[#e7e0d2] flex flex-wrap items-center justify-between gap-2">
                    <button
                      onClick={() => handlePlayVideo(vid)}
                      className="text-xs font-semibold text-[#0f2544] hover:text-[#a87e28] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" /> Watch Now
                    </button>
                    {vid.has_downloadable_file ? (
                      <button
                        onClick={() =>
                          handleDownload(
                            `/videos/${vid.id}/download/`,
                            `${vid.title}.${vid.file_extension || "mp4"}`,
                            vid.title
                          )
                        }
                        className={isApproved ? "btn-primary !py-1.5 !px-3 !text-xs" : "btn-outline !py-1.5 !px-3 !text-xs"}
                      >
                        {isApproved ? <Download className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                        {isApproved ? "Download" : "Login"}
                      </button>
                    ) : vid.external_url ? (
                      <a
                        href={vid.external_url}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-outline !py-1.5 !px-3 !text-xs"
                        onClick={(event) => {
                          if (!isAuthenticated) {
                            event.preventDefault();
                            handlePlayVideo(vid);
                          }
                        }}
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Open Link
                      </a>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Video Player Modal */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="bg-[#09172b] rounded-2xl max-w-4xl w-full overflow-hidden border border-[#c89b3c]/40 shadow-2xl animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <h3 className="font-display text-2xl font-bold text-white truncate">
                {activeVideo.title}
              </h3>
              <button
                onClick={() => setActiveVideo(null)}
                className="text-white/70 hover:text-white p-1 cursor-pointer"
                aria-label="Close video player"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="aspect-video bg-black">
              {activeVideo.video_url ? (
                <video controls autoPlay src={activeVideo.video_url} className="w-full h-full" />
              ) : getYoutubeEmbedUrl(activeVideo.external_url) ? (
                <iframe
                  src={getYoutubeEmbedUrl(activeVideo.external_url)}
                  title={activeVideo.title}
                  className="w-full h-full"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white/80 p-6 text-center">
                  <p className="mb-3">This video is hosted externally.</p>
                  <a
                    href={activeVideo.external_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-gold"
                  >
                    <ExternalLink className="w-4 h-4" /> Open External Video
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
