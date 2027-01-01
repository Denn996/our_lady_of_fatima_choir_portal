import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Download,
  FileMusic,
  Headphones,
  Heart,
  Image as ImageIcon,
  Pause,
  Play,
  Printer,
  Save,
  ShieldCheck,
  Users,
  Video,
} from "lucide-react";
import {
  api,
  downloadProtectedFile,
  extractErrorMessage,
  unwrapResults,
} from "../api/client";
import { PageHeader } from "../components/PageHeader";
import { BookmarkButton } from "../components/BookmarkButton";
import { EmptyState } from "../components/EmptyState";
import { FileDropzone } from "../components/FileDropzone";
import { useAuth } from "../context/AuthContext";
import { useBookmarks } from "../context/BookmarksContext";
import { usePlayer } from "../context/PlayerContext";
import { useToast } from "../context/ToastContext";
import { VOICE_PART_OPTIONS, formatBytes, formatDate } from "../utils/format";

const TABS = [
  { id: "notes", label: "Music Notes", icon: FileMusic },
  { id: "recordings", label: "Recordings", icon: Headphones },
  { id: "videos", label: "Videos", icon: Video },
  { id: "images", label: "Images", icon: ImageIcon },
  { id: "favorites", label: "Saved Favorites", icon: Heart },
  { id: "register", label: "Members Register", icon: Users },
  { id: "profile", label: "My Profile", icon: Save },
];

export function MemberPortalPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "notes";
  const [tab, setTab] = useState(TABS.some((t) => t.id === initialTab) ? initialTab : "notes");

  const { user, isAdmin, isTeacher, refreshProfile } = useAuth();
  const { savedData, totalSaved } = useBookmarks();
  const { currentTrack, isPlaying, playTrack } = usePlayer();
  const { showToast } = useToast();

  const [notes, setNotes] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [videos, setVideos] = useState([]);
  const [images, setImages] = useState([]);
  const [members, setMembers] = useState([]);
  const [stats, setStats] = useState(null);
  const [voiceFilter, setVoiceFilter] = useState("");
  const [avatarFile, setAvatarFile] = useState(null);

  const [profileForm, setProfileForm] = useState({
    full_name: user?.full_name || "",
    voice_part: user?.voice_part || "soprano",
    phone_number: user?.phone_number || "",
    year_of_study: user?.year_of_study || "",
    faculty_or_course: user?.faculty_or_course || "",
    bio: user?.bio || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const loadAll = async () => {
    try {
      const [n, r, v, i, m, s] = await Promise.all([
        api.get("/music-notes/"),
        api.get("/recordings/"),
        api.get("/videos/"),
        api.get("/gallery/"),
        api.get("/auth/members/", { params: voiceFilter ? { voice_part: voiceFilter } : {} }),
        api.get("/stats/"),
      ]);
      setNotes(unwrapResults(n.data));
      setRecordings(unwrapResults(r.data));
      setVideos(unwrapResults(v.data));
      setImages(unwrapResults(i.data));
      setMembers(unwrapResults(m.data));
      setStats(s.data);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  useEffect(() => {
    loadAll();
  }, [voiceFilter]);

  const switchTab = (next) => {
    setTab(next);
    setSearchParams(next === "notes" ? {} : { tab: next });
  };

  const handleDownload = async (endpoint, filename, label) => {
    try {
      await downloadProtectedFile(endpoint, filename);
      showToast(`Downloaded "${label}"`);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err, "Download failed."), "error");
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const fd = new FormData();
      Object.entries(profileForm).forEach(([k, v]) => fd.append(k, v ?? ""));
      if (avatarFile) fd.append("avatar", avatarFile);
      await api.patch("/auth/me/", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setAvatarFile(null);
      await refreshProfile();
      showToast("Your choir profile has been updated.");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Approved Member Access"
        title={`Welcome, ${user?.full_name || user?.username}`}
        subtitle={`Voice Part: ${user?.voice_part_display || "Member"} • Role: ${user?.role_display || "Member"} — Download music notes, recordings, choir images, and music videos anytime.`}
        actions={
          (isAdmin || isTeacher) && (
            <Link to="/admin" className="btn-gold">
              <ShieldCheck className="w-4 h-4" />
              {isAdmin ? "Open Admin Panel" : "Upload Music Notes"}
            </Link>
          )
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-7">
          {[
            { label: "Total Members", value: stats?.members_count, icon: Users },
            { label: "Total Recordings", value: stats?.recordings_count, icon: Headphones },
            { label: "Total Music Notes", value: stats?.music_notes_count, icon: FileMusic },
            { label: "Videos & Photos", value: stats?.videos_and_photos_count, icon: ImageIcon },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="choir-card p-4 sm:p-5">
              <Icon className="w-5 h-5 text-[#c89b3c] mb-2" />
              <div className="font-display text-3xl font-bold text-[#0f2544] tabular-nums">
                {value ?? "—"}
              </div>
              <div className="text-xs sm:text-sm text-[#1e242b]/65 mt-1">{label}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 mb-7 border-b border-[#e7e0d2] pb-4 no-print">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => switchTab(id)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                tab === id
                  ? "bg-[#0f2544] text-[#e0b85a] shadow-sm"
                  : "bg-white border border-[#e7e0d2] text-[#0f2544]/80 hover:border-[#c89b3c]"
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
              {id === "favorites" && totalSaved > 0 && (
                <span className="ml-0.5 rounded-full bg-[#c89b3c] text-[#09172b] px-1.5 py-0.5 text-[10px] font-bold">
                  {totalSaved}
                </span>
              )}
            </button>
          ))}
        </div>

        {tab === "notes" && (
          <div className="choir-card overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#faf8f4] border-b border-[#e7e0d2] text-xs uppercase tracking-wider text-[#0f2544]/75">
                <tr>
                  <th className="px-5 py-3.5">Song Title</th>
                  <th className="px-5 py-3.5">Notation</th>
                  <th className="px-5 py-3.5">Voice Part</th>
                  <th className="px-5 py-3.5">Key / Size</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e7e0d2]">
                {notes.map((n) => (
                  <tr key={n.id} className="hover:bg-[#faf8f4]/70">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-[#0f2544]">{n.title}</div>
                      <div className="text-xs text-[#1e242b]/60">{n.composer || "Choir Team"}</div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="badge bg-[#f3efe6] text-[#0f2544]">
                        {n.notation_type_display}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs">{n.voice_part_display}</td>
                    <td className="px-5 py-3.5 text-xs text-[#1e242b]/70">
                      {n.key_signature || "—"} {n.file_size ? `• ${formatBytes(n.file_size)}` : ""}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <BookmarkButton itemType="note" objectId={n.id} label={n.title} className="!p-1.5" />
                        <button
                          onClick={() =>
                            handleDownload(
                              `/music-notes/${n.id}/download/`,
                              `${n.title}.${n.file_extension || "pdf"}`,
                              n.title
                            )
                          }
                          className="btn-primary !py-1.5 !px-3 !text-xs"
                        >
                          <Download className="w-3.5 h-3.5" /> Download
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "recordings" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recordings.map((r) => {
              const active = currentTrack?.id === r.id && isPlaying;
              return (
                <div
                  key={r.id}
                  className={`choir-card p-4 flex items-center gap-4 ${
                    currentTrack?.id === r.id ? "!border-[#c89b3c] bg-[#fffdf8]" : ""
                  }`}
                >
                  <button
                    onClick={() => playTrack(r, recordings)}
                    className="w-12 h-12 rounded-full bg-[#0f2544] hover:bg-[#16335b] text-[#e0b85a] flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    {active ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 ml-0.5 fill-current" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-display text-xl font-bold text-[#0f2544] truncate">{r.title}</h3>
                    <p className="text-xs text-[#1e242b]/65 truncate">
                      {r.composer || "Fatima Choir"} • {r.category_display}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <BookmarkButton itemType="recording" objectId={r.id} label={r.title} className="!p-1.5" />
                    <button
                      onClick={() =>
                        handleDownload(
                          `/recordings/${r.id}/download/`,
                          `${r.title}.${r.file_extension || "wav"}`,
                          r.title
                        )
                      }
                      className="btn-primary !py-1.5 !px-3 !text-xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === "videos" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {videos.map((v) => (
              <div key={v.id} className="choir-card overflow-hidden flex flex-col">
                {v.thumbnail_url && (
                  <img src={v.thumbnail_url} alt={v.title} className="aspect-video w-full object-cover" />
                )}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="badge bg-[#f3efe6] text-[#0f2544] mb-1.5">{v.category_display}</span>
                      <h3 className="font-display text-xl font-bold text-[#0f2544]">{v.title}</h3>
                      <p className="text-xs text-[#1e242b]/65 mt-1">{v.location} • {formatDate(v.shoot_date)}</p>
                    </div>
                    <BookmarkButton itemType="video" objectId={v.id} label={v.title} className="!p-1.5" />
                  </div>
                  {v.has_downloadable_file ? (
                    <button
                      onClick={() =>
                        handleDownload(
                          `/videos/${v.id}/download/`,
                          `${v.title}.${v.file_extension || "mp4"}`,
                          v.title
                        )
                      }
                      className="btn-primary !text-xs !py-2 w-full"
                    >
                      <Download className="w-3.5 h-3.5" /> Download Video
                    </button>
                  ) : (
                    <a
                      href={v.external_url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-outline !text-xs !py-2 w-full"
                    >
                      Watch External Video
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "images" && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {images.map((img) => (
              <div key={img.id} className="choir-card overflow-hidden flex flex-col">
                <div className="relative">
                  <img src={img.image_url} alt={img.title} className="aspect-[4/3] w-full object-cover" />
                  <div className="absolute top-2 right-2">
                    <BookmarkButton itemType="image" objectId={img.id} label={img.title} className="!p-1.5 !bg-white/90" />
                  </div>
                </div>
                <div className="p-3 flex flex-col gap-2">
                  <div className="font-semibold text-xs text-[#0f2544] truncate">{img.title}</div>
                  <button
                    onClick={() =>
                      handleDownload(
                        `/gallery/${img.id}/download/`,
                        `${img.title}.${img.file_extension || "png"}`,
                        img.title
                      )
                    }
                    className="btn-primary !py-1.5 !px-2.5 !text-xs w-full"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "favorites" && (
          totalSaved === 0 ? (
            <EmptyState
              icon={Heart}
              title="No saved favorites yet"
              description="Tap the heart icon on any music note, recording, video, or photo to bookmark it here for quick rehearsal access."
            />
          ) : (
            <div className="space-y-6">
              {savedData.music_notes.length > 0 && (
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#0f2544] mb-3">Saved Music Notes</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {savedData.music_notes.map((n) => (
                      <div key={n.id} className="choir-card p-4 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-[#0f2544] truncate">{n.title}</div>
                          <div className="text-xs text-[#1e242b]/60">{n.notation_type_display} • {n.voice_part_display}</div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <BookmarkButton itemType="note" objectId={n.id} label={n.title} className="!p-1.5" />
                          <button
                            onClick={() => handleDownload(`/music-notes/${n.id}/download/`, `${n.title}.${n.file_extension || "pdf"}`, n.title)}
                            className="btn-primary !py-1.5 !px-3 !text-xs"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {savedData.recordings.length > 0 && (
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#0f2544] mb-3">Saved Recordings</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {savedData.recordings.map((r) => (
                      <div key={r.id} className="choir-card p-4 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            onClick={() => playTrack(r, savedData.recordings)}
                            className="w-9 h-9 rounded-full bg-[#c89b3c] text-[#09172b] flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <Play className="w-4 h-4 ml-0.5 fill-current" />
                          </button>
                          <div className="min-w-0">
                            <div className="font-semibold text-[#0f2544] truncate">{r.title}</div>
                            <div className="text-xs text-[#1e242b]/60">{r.category_display}</div>
                          </div>
                        </div>
                        <BookmarkButton itemType="recording" objectId={r.id} label={r.title} className="!p-1.5" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {savedData.videos.length > 0 && (
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#0f2544] mb-3">Saved Videos</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {savedData.videos.map((v) => (
                      <div key={v.id} className="choir-card p-3 flex items-center justify-between gap-3">
                        <div className="font-semibold text-sm text-[#0f2544] truncate">{v.title}</div>
                        <BookmarkButton itemType="video" objectId={v.id} label={v.title} className="!p-1.5" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {savedData.images.length > 0 && (
                <div>
                  <h3 className="font-display text-2xl font-bold text-[#0f2544] mb-3">Saved Photos</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {savedData.images.map((img) => (
                      <div key={img.id} className="choir-card overflow-hidden">
                        <img src={img.image_url} alt={img.title} className="aspect-[4/3] w-full object-cover" />
                        <div className="p-2 flex items-center justify-between gap-1">
                          <span className="text-xs font-medium truncate">{img.title}</span>
                          <BookmarkButton itemType="image" objectId={img.id} label={img.title} className="!p-1" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )
        )}

        {tab === "register" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 no-print">
              <p className="text-sm text-[#1e242b]/70">
                Showing <strong>{members.length}</strong> active choir members.
              </p>
              <div className="flex items-center gap-2">
                <select
                  value={voiceFilter}
                  onChange={(e) => setVoiceFilter(e.target.value)}
                  className="input-field !w-44"
                >
                  <option value="">All Voice Parts</option>
                  {VOICE_PART_OPTIONS.map((v) => (
                    <option key={v.value} value={v.value}>{v.label}</option>
                  ))}
                </select>
                <button onClick={() => window.print()} className="btn-outline !text-xs">
                  <Printer className="w-4 h-4" /> Print
                </button>
              </div>
            </div>
            <div className="choir-card overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#faf8f4] border-b border-[#e7e0d2] text-xs uppercase tracking-wider text-[#0f2544]/75">
                  <tr>
                    <th className="px-5 py-3.5">Member Name</th>
                    <th className="px-5 py-3.5">Voice Part</th>
                    <th className="px-5 py-3.5">Role</th>
                    <th className="px-5 py-3.5">Year / Course</th>
                    <th className="px-5 py-3.5">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e7e0d2]">
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td className="px-5 py-3 font-semibold text-[#0f2544]">{m.full_name}</td>
                      <td className="px-5 py-3">
                        <span className="badge bg-[#f3efe6] text-[#0f2544]">{m.voice_part_display}</span>
                      </td>
                      <td className="px-5 py-3 text-xs">{m.role_display}</td>
                      <td className="px-5 py-3 text-xs text-[#1e242b]/70">
                        {m.year_of_study || "—"} {m.faculty_or_course ? `• ${m.faculty_or_course}` : ""}
                      </td>
                      <td className="px-5 py-3 text-xs text-[#1e242b]/60">{formatDate(m.joined_date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "profile" && (
          <form onSubmit={saveProfile} className="choir-card max-w-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-4">
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.full_name}
                  className="w-16 h-16 rounded-full object-cover border-2 border-[#c89b3c]"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-[#0f2544] text-[#e0b85a] flex items-center justify-center font-display text-2xl font-bold">
                  {(user?.full_name || user?.username || "M").slice(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <h2 className="font-display text-3xl font-bold text-[#0f2544]">My Choir Profile</h2>
                <p className="text-xs text-[#1e242b]/65">{user?.email}</p>
              </div>
            </div>

            <FileDropzone
              label="Update Profile Photo (optional)"
              accept="image/*"
              file={avatarFile}
              onChange={setAvatarFile}
              hint="PNG, JPG, or WebP"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="label-text">Full Name</label>
                <input
                  className="input-field"
                  value={profileForm.full_name}
                  onChange={(e) => setProfileForm((p) => ({ ...p, full_name: e.target.value }))}
                />
              </div>
              <div>
                <label className="label-text">Voice Part</label>
                <select
                  className="input-field"
                  value={profileForm.voice_part}
                  onChange={(e) => setProfileForm((p) => ({ ...p, voice_part: e.target.value }))}
                >
                  {VOICE_PART_OPTIONS.map((v) => (
                    <option key={v.value} value={v.value}>{v.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-text">Phone Number</label>
                <input
                  className="input-field"
                  value={profileForm.phone_number}
                  onChange={(e) => setProfileForm((p) => ({ ...p, phone_number: e.target.value }))}
                />
              </div>
              <div>
                <label className="label-text">Year of Study</label>
                <input
                  className="input-field"
                  value={profileForm.year_of_study}
                  onChange={(e) => setProfileForm((p) => ({ ...p, year_of_study: e.target.value }))}
                />
              </div>
              <div>
                <label className="label-text">Faculty / Course</label>
                <input
                  className="input-field"
                  value={profileForm.faculty_or_course}
                  onChange={(e) => setProfileForm((p) => ({ ...p, faculty_or_course: e.target.value }))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="label-text">Short Bio</label>
                <textarea
                  rows={3}
                  className="input-field"
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                />
              </div>
            </div>
            <button type="submit" disabled={savingProfile} className="btn-primary">
              <Save className="w-4 h-4" />
              {savingProfile ? "Saving…" : "Save Changes"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
