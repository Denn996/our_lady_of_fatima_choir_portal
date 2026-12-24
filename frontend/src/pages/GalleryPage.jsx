import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Image as ImageIcon,
  Lock,
  MapPin,
  Search,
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
import { MediaTileSkeleton } from "../components/Skeletons";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatDate } from "../utils/format";

const ALBUMS = [
  { value: "", label: "All Albums" },
  { value: "mass", label: "Mass & Liturgy" },
  { value: "rehearsal", label: "Rehearsals" },
  { value: "concert", label: "Concerts & Shoots" },
  { value: "retreat", label: "Retreats & Outings" },
  { value: "leadership", label: "Choir Leadership" },
  { value: "portrait", label: "Group Portraits" },
];

export function GalleryPage() {
  const [images, setImages] = useState([]);
  const [album, setAlbum] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const { isApproved } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const selected = selectedIndex >= 0 ? images[selectedIndex] || null : null;

  const fetchGallery = async (selectedAlbum = album, query = search) => {
    setLoading(true);
    try {
      const params = {};
      if (selectedAlbum) params.album = selectedAlbum;
      if (query) params.search = query;
      const res = await api.get("/gallery/", { params });
      setImages(unwrapResults(res.data));
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGallery(album);
  }, [album]);

  // Keyboard navigation in lightbox
  useEffect(() => {
    if (selectedIndex < 0) return;
    const onKey = (e) => {
      if (e.key === "Escape") setSelectedIndex(-1);
      if (e.key === "ArrowRight") setSelectedIndex((i) => (i + 1) % images.length);
      if (e.key === "ArrowLeft") setSelectedIndex((i) => (i - 1 + images.length) % images.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedIndex, images.length]);

  const handleDownload = async (img) => {
    if (!isApproved) {
      showToast("Please log in as an approved choir member to download photos.", "error");
      navigate("/login");
      return;
    }
    try {
      await downloadProtectedFile(
        `/gallery/${img.id}/download/`,
        `${img.title}.${img.file_extension || "png"}`
      );
      showToast(`Downloading "${img.title}"…`);
      fetchGallery(album, search);
    } catch (err) {
      showToast(extractErrorMessage(err, "Download failed."), "error");
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Memories in Ministry"
        title="Choir Photo Gallery"
        subtitle="Browse moments from Mass animations, rehearsals, concerts, retreats, and music video shoots. Use arrow keys inside the lightbox to browse smoothly."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap gap-2">
            {ALBUMS.map((a) => (
              <button
                key={a.value}
                onClick={() => setAlbum(a.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  album === a.value
                    ? "bg-[#0f2544] text-[#e0b85a]"
                    : "bg-white border border-[#e7e0d2] text-[#0f2544]/80 hover:border-[#c89b3c]"
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchGallery(album, search);
            }}
            className="flex gap-2 w-full md:w-auto"
          >
            <div className="relative flex-1 md:w-64">
              <Search className="w-4 h-4 text-[#1e242b]/40 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title or location…"
                className="input-field !pl-9"
              />
            </div>
            <button type="submit" className="btn-primary !py-2">
              Search
            </button>
          </form>
        </div>

        {loading ? (
          <MediaTileSkeleton count={6} />
        ) : images.length === 0 ? (
          <EmptyState
            icon={ImageIcon}
            title="No choir images found"
            description="Try a different album or check back after new photos are uploaded."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {images.map((img, idx) => (
              <figure key={img.id} className="choir-card overflow-hidden flex flex-col">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#f3efe6]">
                  <button
                    onClick={() => setSelectedIndex(idx)}
                    className="w-full h-full cursor-pointer group block"
                  >
                    <img
                      src={img.image_url}
                      alt={img.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  </button>
                  <div className="absolute top-3 right-3">
                    <BookmarkButton
                      itemType="image"
                      objectId={img.id}
                      label={img.title}
                      className="!bg-white/90 backdrop-blur"
                    />
                  </div>
                </div>
                <figcaption className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="badge bg-[#f3efe6] text-[#0f2544]">
                        {img.album_display}
                      </span>
                      <span className="text-[11px] text-[#1e242b]/55">
                        {formatDate(img.taken_date)}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#0f2544]">
                      {img.title}
                    </h3>
                    {img.caption && (
                      <p className="text-xs text-[#1e242b]/70 mt-1 line-clamp-2">{img.caption}</p>
                    )}
                  </div>
                  <div className="pt-3 border-t border-[#e7e0d2] flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#1e242b]/60 inline-flex items-center gap-1 truncate">
                      {img.location && <MapPin className="w-3 h-3 text-[#c89b3c] shrink-0" />}
                      {img.location || `${img.download_count} downloads`}
                    </span>
                    <button
                      onClick={() => handleDownload(img)}
                      className={isApproved ? "btn-primary !py-1.5 !px-3 !text-xs shrink-0" : "btn-outline !py-1.5 !px-3 !text-xs shrink-0"}
                    >
                      {isApproved ? <Download className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      {isApproved ? "Download" : "Login"}
                    </button>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>

      {/* Keyboard-Navigable Lightbox */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/88 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedIndex(-1)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-[#09172b]">
              <img
                src={selected.image_url}
                alt={selected.title}
                className="max-h-[68vh] w-full object-contain mx-auto"
              />
              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setSelectedIndex((i) => (i - 1 + images.length) % images.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 text-white hover:bg-black/85 cursor-pointer"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setSelectedIndex((i) => (i + 1) % images.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/60 text-white hover:bg-black/85 cursor-pointer"
                    aria-label="Next image"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
              <button
                onClick={() => setSelectedIndex(-1)}
                className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black/85 cursor-pointer"
                aria-label="Close lightbox"
              >
                <X className="w-5 h-5" />
              </button>
              <span className="absolute bottom-3 left-3 badge bg-black/65 text-white">
                {selectedIndex + 1} / {images.length}
              </span>
            </div>
            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#0f2544]">
                  {selected.title}
                </h3>
                {selected.caption && (
                  <p className="text-sm text-[#1e242b]/75 mt-1">{selected.caption}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <BookmarkButton itemType="image" objectId={selected.id} label={selected.title} />
                <button
                  onClick={() => handleDownload(selected)}
                  className="btn-primary"
                >
                  {isApproved ? <Download className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  {isApproved ? "Download" : "Login"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
