import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Download,
  Eye,
  FileMusic,
  Lock,
  Search,
  Upload,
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
import { CardSkeletonGrid } from "../components/Skeletons";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatBytes, formatDate } from "../utils/format";

export function MusicNotesPage() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [notationFilter, setNotationFilter] = useState("");
  const [partFilter, setPartFilter] = useState("");
  const [previewNote, setPreviewNote] = useState(null);

  const { isApproved, isTeacher } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const fetchNotes = async () => {
    setLoading(true);
    try {
      const params = {};
      if (search) params.search = search;
      if (notationFilter) params.notation_type = notationFilter;
      if (partFilter) params.voice_part = partFilter;
      const res = await api.get("/music-notes/", { params });
      setNotes(unwrapResults(res.data));
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, [notationFilter, partFilter]);

  const handleDownload = async (note) => {
    if (!isApproved) {
      showToast("Please log in as an approved choir member to download music notes.", "error");
      navigate("/login");
      return;
    }
    try {
      await downloadProtectedFile(
        `/music-notes/${note.id}/download/`,
        `${note.title}.${note.file_extension || "pdf"}`
      );
      showToast(`Downloading "${note.title}"…`);
      fetchNotes();
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to download music note."), "error");
    }
  };

  const canInlinePreview = (note) => {
    const ext = (note.file_extension || "").toLowerCase();
    return ["pdf", "png", "jpg", "jpeg", "webp"].includes(ext);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Training & Repertoire Archive"
        title="Music Notes & Sheet Music"
        subtitle="Preview scores right in your browser, bookmark pieces for rehearsal, and download staff notation, tonic sol-fa, and trainer guides."
        actions={
          isTeacher && (
            <Link to="/admin?tab=notes" className="btn-gold">
              <Upload className="w-4 h-4" /> Upload Music Note
            </Link>
          )
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="choir-card p-4 sm:p-5 mb-8 flex flex-col md:flex-row gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchNotes();
            }}
            className="flex-1 flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#1e242b]/40 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search song title, composer, liturgical category…"
                className="input-field !pl-9"
              />
            </div>
            <button type="submit" className="btn-primary">
              Search
            </button>
          </form>
          <select
            value={notationFilter}
            onChange={(e) => setNotationFilter(e.target.value)}
            className="input-field md:w-48"
          >
            <option value="">All Notation Types</option>
            <option value="staff">Staff Notation</option>
            <option value="solfa">Tonic Sol-fa</option>
            <option value="chords">Lyrics &amp; Chords</option>
            <option value="training">Training Guide</option>
          </select>
          <select
            value={partFilter}
            onChange={(e) => setPartFilter(e.target.value)}
            className="input-field md:w-44"
          >
            <option value="">All Voice Parts</option>
            <option value="full">Full Score (SATB)</option>
            <option value="soprano">Soprano</option>
            <option value="alto">Alto</option>
            <option value="tenor">Tenor</option>
            <option value="bass">Bass</option>
            <option value="instrumental">Instrumental</option>
          </select>
        </div>

        {loading ? (
          <CardSkeletonGrid count={6} />
        ) : notes.length === 0 ? (
          <EmptyState
            icon={FileMusic}
            title="No music notes found"
            description="Adjust your filters or wait for choir teachers to upload new scores."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {notes.map((note) => (
              <article key={note.id} className="choir-card p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="badge bg-[#0f2544] text-[#e0b85a]">
                        {note.notation_type_display}
                      </span>
                      <span className="badge bg-[#f3efe6] text-[#0f2544]">
                        {note.voice_part_display}
                      </span>
                      {note.file_extension && (
                        <span className="badge bg-[#c89b3c]/18 text-[#7a5a14] uppercase">
                          {note.file_extension}
                        </span>
                      )}
                    </div>
                    <BookmarkButton itemType="note" objectId={note.id} label={note.title} />
                  </div>

                  <h3 className="font-display text-2xl font-bold text-[#0f2544] leading-snug">
                    {note.title}
                  </h3>
                  <p className="text-xs text-[#1e242b]/65 mt-1">
                    {note.composer || "Arr. Choir Team"}
                    {note.liturgical_category ? ` • ${note.liturgical_category}` : ""}
                  </p>

                  {(note.key_signature || note.tempo) && (
                    <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#0f2544] bg-[#faf8f4] border border-[#e7e0d2] rounded-lg px-3 py-2">
                      {note.key_signature && <span><strong>Key:</strong> {note.key_signature}</span>}
                      {note.tempo && <span><strong>Tempo:</strong> {note.tempo}</span>}
                    </div>
                  )}

                  {note.teaching_notes && (
                    <p className="text-xs text-[#1e242b]/75 mt-3 leading-relaxed border-l-2 border-[#c89b3c] pl-3">
                      {note.teaching_notes}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-[#e7e0d2] space-y-2.5 text-xs">
                  <div className="text-[#1e242b]/55 flex items-center justify-between">
                    <span>{note.download_count} downloads{note.file_size ? ` • ${formatBytes(note.file_size)}` : ""}</span>
                    <span>{formatDate(note.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {canInlinePreview(note) && note.file_url && (
                      <button
                        onClick={() => setPreviewNote(note)}
                        className="btn-outline flex-1 !py-2 !px-3 !text-xs"
                      >
                        <Eye className="w-3.5 h-3.5" /> Preview
                      </button>
                    )}
                    <button
                      onClick={() => handleDownload(note)}
                      className={
                        isApproved
                          ? "btn-primary flex-1 !py-2 !px-3 !text-xs"
                          : "btn-outline flex-1 !py-2 !px-3 !text-xs"
                      }
                    >
                      {isApproved ? <Download className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      {isApproved ? "Download" : "Login"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Inline PDF / Image Score Preview Modal */}
      {previewNote && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewNote(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden shadow-2xl animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-[#0f2544] text-white border-b border-[#c89b3c]/40">
              <div className="min-w-0">
                <h3 className="font-display text-2xl font-bold truncate">{previewNote.title}</h3>
                <p className="text-xs text-[#e0b85a]">
                  {previewNote.notation_type_display} • {previewNote.voice_part_display}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleDownload(previewNote)}
                  className="btn-gold !py-1.5 !px-3 !text-xs"
                >
                  {isApproved ? <Download className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  Download
                </button>
                <button
                  onClick={() => setPreviewNote(null)}
                  className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 cursor-pointer"
                  aria-label="Close preview"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-[#f3efe6] overflow-auto">
              {(previewNote.file_extension || "").toLowerCase() === "pdf" ? (
                <iframe
                  src={previewNote.file_url}
                  title={previewNote.title}
                  className="w-full h-full border-0"
                />
              ) : (
                <img
                  src={previewNote.file_url}
                  alt={previewNote.title}
                  className="max-w-full mx-auto p-4"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
