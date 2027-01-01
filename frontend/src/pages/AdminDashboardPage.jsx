import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  FileMusic,
  Headphones,
  Image as ImageIcon,
  LayoutDashboard,
  Pencil,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  UserX,
  Users,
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
import { FileDropzone } from "../components/FileDropzone";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { VOICE_PART_OPTIONS, formatDate, formatTime } from "../utils/format";

function buildFormData(obj) {
  const fd = new FormData();
  Object.entries(obj).forEach(([k, v]) => {
    if (v === null || v === undefined || v === "") return;
    if (typeof v === "boolean") fd.append(k, v ? "true" : "false");
    else fd.append(k, v);
  });
  return fd;
}

const EMPTY_NOTE = { title: "", composer: "", notation_type: "staff", voice_part: "full", liturgical_category: "", key_signature: "", tempo: "", teaching_notes: "", note_file: null };
const EMPTY_REC = { title: "", composer: "", category: "offertory", voice_focus: "all", duration: "", lyrics_or_notes: "", recorded_date: "", is_featured: false, audio_file: null, cover_image: null };
const EMPTY_VID = { title: "", category: "music_video", description: "", external_url: "", location: "", shoot_date: "", is_featured: false, video_file: null, thumbnail: null };
const EMPTY_IMG = { title: "", album: "mass", caption: "", location: "", taken_date: "", image: null };
const EMPTY_EV = { title: "", category: "mass", event_date: "", start_time: "", end_time: "", venue: "", description: "", is_pinned: false, is_published: true, poster: null };
const EMPTY_SCH = { day_of_week: "tuesday", start_time: "17:30", end_time: "19:30", venue: "", focus: "", trainer_name: "", notice: "", is_active: true };
const EMPTY_LD = { full_name: "", title: "", term: "2026/2027", voice_part: "", bio: "", phone_number: "", email: "", display_order: 1, is_current: true, photo: null };
const EMPTY_NEW_MEMBER = { full_name: "", username: "", email: "", password: "", role: "member", voice_part: "soprano", registration_number: "", phone_number: "", year_of_study: "", faculty_or_course: "", is_approved: true };

export function AdminDashboardPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const availableTabs = isAdmin
    ? [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "members", label: "Members", icon: Users },
        { id: "notes", label: "Music Notes", icon: FileMusic },
        { id: "recordings", label: "Recordings", icon: Headphones },
        { id: "videos", label: "Videos", icon: Video },
        { id: "images", label: "Images", icon: ImageIcon },
        { id: "events", label: "Events", icon: CalendarDays },
        { id: "schedule", label: "Practice Days", icon: Clock },
        { id: "leaders", label: "Leaders", icon: ShieldCheck },
      ]
    : [{ id: "notes", label: "Music Notes Upload", icon: FileMusic }];

  const defaultTab = isAdmin ? searchParams.get("tab") || "overview" : "notes";
  const [tab, setTab] = useState(
    availableTabs.some((t) => t.id === defaultTab) ? defaultTab : availableTabs[0].id
  );

  const [stats, setStats] = useState(null);
  const [members, setMembers] = useState([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberStatus, setMemberStatus] = useState("");
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberForm, setNewMemberForm] = useState(EMPTY_NEW_MEMBER);

  const [notes, setNotes] = useState([]);
  const [recordings, setRecordings] = useState([]);
  const [videos, setVideos] = useState([]);
  const [images, setImages] = useState([]);
  const [events, setEvents] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [leaders, setLeaders] = useState([]);

  const [busy, setBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Forms + Edit IDs
  const [noteForm, setNoteForm] = useState(EMPTY_NOTE);
  const [recForm, setRecForm] = useState(EMPTY_REC);
  const [vidForm, setVidForm] = useState(EMPTY_VID);
  const [imgForm, setImgForm] = useState(EMPTY_IMG);

  const [evForm, setEvForm] = useState(EMPTY_EV);
  const [editingEvId, setEditingEvId] = useState(null);

  const [schForm, setSchForm] = useState(EMPTY_SCH);
  const [editingSchId, setEditingSchId] = useState(null);

  const [ldForm, setLdForm] = useState(EMPTY_LD);
  const [editingLdId, setEditingLdId] = useState(null);

  const refreshAll = async () => {
    try {
      const reqs = [api.get("/stats/"), api.get("/music-notes/")];
      if (isAdmin) {
        reqs.push(
          api.get("/auth/members/"),
          api.get("/recordings/"),
          api.get("/videos/"),
          api.get("/gallery/"),
          api.get("/events/"),
          api.get("/practice-schedules/"),
          api.get("/leaders/")
        );
      }
      const results = await Promise.all(reqs);
      setStats(results[0].data);
      setNotes(unwrapResults(results[1].data));
      if (isAdmin) {
        setMembers(unwrapResults(results[2].data));
        setRecordings(unwrapResults(results[3].data));
        setVideos(unwrapResults(results[4].data));
        setImages(unwrapResults(results[5].data));
        setEvents(unwrapResults(results[6].data));
        setSchedules(unwrapResults(results[7].data));
        setLeaders(unwrapResults(results[8].data));
      }
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  useEffect(() => {
    refreshAll();
  }, [isAdmin]);

  const submitForm = async (e, endpoint, data, resetFn, label, editId = null) => {
    e.preventDefault();
    setBusy(true);
    setUploadProgress(0);
    try {
      const url = editId ? `${endpoint}${editId}/` : endpoint;
      const method = editId ? api.patch : api.post;
      await method(url, buildFormData(data), {
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });
      showToast(`${label} ${editId ? "updated" : "saved"} successfully.`);
      resetFn();
      refreshAll();
    } catch (err) {
      showToast(extractErrorMessage(err, `Failed to save ${label}.`), "error");
    } finally {
      setBusy(false);
      setUploadProgress(0);
    }
  };

  const deleteItem = async (endpoint, label) => {
    if (!window.confirm(`Delete this ${label}? This action cannot be undone.`)) return;
    try {
      await api.delete(endpoint);
      showToast(`${label} deleted.`);
      refreshAll();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleMemberAction = async (memberId, actionName, label) => {
    try {
      await api.post(`/auth/members/${memberId}/${actionName}/`);
      showToast(label);
      refreshAll();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleRoleChange = async (memberId, role) => {
    try {
      await api.patch(`/auth/members/${memberId}/`, { role });
      showToast("Member role updated.");
      refreshAll();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const handleCreateMember = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/auth/members/", newMemberForm);
      showToast(`Added ${newMemberForm.full_name} to the choir register.`);
      setNewMemberForm(EMPTY_NEW_MEMBER);
      setShowAddMember(false);
      refreshAll();
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const exportRegisterCsv = async () => {
    try {
      await downloadProtectedFile(
        "/auth/members/export_csv/",
        "fatima_choir_members_register.csv"
      );
      showToast("Exported members register CSV.");
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  const filteredMembers = members.filter((m) => {
    if (memberStatus === "approved" && !m.is_approved) return false;
    if (memberStatus === "pending" && m.is_approved) return false;
    if (memberSearch.trim()) {
      const q = memberSearch.toLowerCase();
      return (
        m.full_name?.toLowerCase().includes(q) ||
        m.email?.toLowerCase().includes(q) ||
        m.registration_number?.toLowerCase().includes(q) ||
        m.voice_part_display?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const ProgressBar = () =>
    busy && uploadProgress > 0 ? (
      <div className="space-y-1">
        <div className="h-2 rounded-full bg-[#e7e0d2] overflow-hidden">
          <div
            className="h-full bg-[#c89b3c] transition-all duration-150"
            style={{ width: `${uploadProgress}%` }}
          />
        </div>
        <div className="text-[11px] text-[#0f2544]/70 text-right font-semibold">
          Uploading {uploadProgress}%
        </div>
      </div>
    ) : null;

  const dlBreakdown = stats?.downloads_breakdown || {};
  const maxDl = Math.max(
    1,
    dlBreakdown.music_notes || 0,
    dlBreakdown.recordings || 0,
    dlBreakdown.videos || 0,
    dlBreakdown.images || 0
  );
  const voiceRows = stats?.voice_part_breakdown
    ? Object.values(stats.voice_part_breakdown)
    : [];
  const maxVoice = Math.max(1, ...voiceRows.map((v) => v.count));

  return (
    <div>
      <PageHeader
        eyebrow={isAdmin ? "Choir Administration Console" : "Trainer / Teacher Panel"}
        title={isAdmin ? "Admin Control Panel" : "Upload Training Music Notes"}
        subtitle={
          isAdmin
            ? "Approve members, analyze choir growth, edit events & schedules, and upload media with drag-and-drop progress tracking."
            : "Upload sheet music, tonic sol-fa, and training guides for Our Lady of Fatima Choir members."
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-wrap gap-2 mb-7 border-b border-[#e7e0d2] pb-4 no-print">
          {availableTabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                tab === id
                  ? "bg-[#0f2544] text-[#e0b85a] shadow-sm"
                  : "bg-white border border-[#e7e0d2] text-[#0f2544]/80 hover:border-[#c89b3c]"
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
              {id === "members" && stats?.pending_approvals_count > 0 && (
                <span className="ml-1 rounded-full bg-amber-400 text-[#09172b] px-1.5 py-0.5 text-[10px] font-bold">
                  {stats.pending_approvals_count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* OVERVIEW WITH VISUAL ANALYTICS */}
        {tab === "overview" && isAdmin && (
          <div className="space-y-6">
            {stats?.pending_approvals_count > 0 && (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-sm text-amber-900">
                  <strong>{stats.pending_approvals_count} member registration{stats.pending_approvals_count === 1 ? "" : "s"}</strong> waiting for your approval to unlock downloads.
                </div>
                <button
                  onClick={() => {
                    setMemberStatus("pending");
                    setTab("members");
                  }}
                  className="btn-primary !py-2 !text-xs shrink-0"
                >
                  Review Pending Members
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Approved Members", value: stats?.members_count ?? 0, accent: "text-[#0f2544]" },
                { label: "Pending Approvals", value: stats?.pending_approvals_count ?? 0, accent: "text-amber-600" },
                { label: "Total Downloads", value: stats?.total_downloads ?? 0, accent: "text-emerald-700" },
                { label: "Upcoming Event RSVPs", value: stats?.total_rsvps ?? 0, accent: "text-[#a87e28]" },
              ].map((card) => (
                <div key={card.label} className="choir-card p-5">
                  <div className="text-xs font-semibold text-[#1e242b]/60">{card.label}</div>
                  <div className={`font-display text-4xl font-bold mt-1 ${card.accent}`}>
                    {card.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Total Members", value: stats?.members_count ?? 0 },
                { label: "Total Recordings", value: stats?.recordings_count ?? 0 },
                { label: "Total Music Notes", value: stats?.music_notes_count ?? 0 },
                { label: "Videos & Photos", value: stats?.videos_and_photos_count ?? 0 },
              ].map((card) => (
                <div key={card.label} className="choir-card p-5">
                  <div className="text-xs font-semibold text-[#1e242b]/60">{card.label}</div>
                  <div className="font-display text-4xl font-bold mt-1 text-[#0f2544] tabular-nums">
                    {card.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Downloads Breakdown Bar Chart */}
              <div className="choir-card p-6">
                <div className="flex items-center gap-2 mb-5">
                  <BarChart3 className="w-5 h-5 text-[#c89b3c]" />
                  <h3 className="font-display text-2xl font-bold text-[#0f2544]">
                    Member Downloads Breakdown
                  </h3>
                </div>
                <div className="space-y-4">
                  {[
                    { label: "Music Notes & Scores", val: dlBreakdown.music_notes || 0, color: "bg-[#0f2544]" },
                    { label: "Audio Recordings", val: dlBreakdown.recordings || 0, color: "bg-[#c89b3c]" },
                    { label: "Choir Images", val: dlBreakdown.images || 0, color: "bg-[#1e4478]" },
                    { label: "Music Videos", val: dlBreakdown.videos || 0, color: "bg-emerald-600" },
                  ].map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-[#0f2544]">
                        <span>{row.label}</span>
                        <span className="tabular-nums">{row.val}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#f3efe6] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${row.color} transition-all duration-500`}
                          style={{ width: `${Math.max(4, (row.val / maxDl) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Voice Part Distribution */}
              <div className="choir-card p-6">
                <div className="flex items-center gap-2 mb-5">
                  <Users className="w-5 h-5 text-[#c89b3c]" />
                  <h3 className="font-display text-2xl font-bold text-[#0f2544]">
                    Choir Voice Part Distribution
                  </h3>
                </div>
                <div className="space-y-3.5">
                  {voiceRows.map((row) => (
                    <div key={row.label} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-[#0f2544]">
                        <span>{row.label}</span>
                        <span className="tabular-nums">{row.count} member{row.count === 1 ? "" : "s"}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#f3efe6] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#0f2544] to-[#c89b3c] transition-all duration-500"
                          style={{ width: `${row.count > 0 ? Math.max(6, (row.count / maxVoice) * 100) : 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MEMBERS REGISTER */}
        {tab === "members" && isAdmin && (
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 no-print">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-4 h-4 text-[#1e242b]/40 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    className="input-field !pl-9 !py-2"
                    placeholder="Search name, reg no, voice…"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                  />
                </div>
                <select
                  value={memberStatus}
                  onChange={(e) => setMemberStatus(e.target.value)}
                  className="input-field !w-40 !py-2"
                >
                  <option value="">All Statuses</option>
                  <option value="approved">Approved Only</option>
                  <option value="pending">Pending Only</option>
                </select>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => setShowAddMember(true)} className="btn-gold !py-2 !text-xs">
                  <Plus className="w-4 h-4" /> Add Member
                </button>
                <button onClick={exportRegisterCsv} className="btn-outline !py-2 !text-xs">
                  <Download className="w-4 h-4" /> Export CSV
                </button>
                <button onClick={() => window.print()} className="btn-outline !py-2 !text-xs">
                  <Printer className="w-4 h-4" /> Print
                </button>
              </div>
            </div>

            <div className="choir-card overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-[#faf8f4] border-b border-[#e7e0d2] text-xs uppercase tracking-wider text-[#0f2544]/75">
                  <tr>
                    <th className="px-4 py-3">Member</th>
                    <th className="px-4 py-3">Voice / Reg No.</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right no-print">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e7e0d2]">
                  {filteredMembers.map((m) => (
                    <tr key={m.id} className="hover:bg-[#faf8f4]/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#0f2544]">{m.full_name}</div>
                        <div className="text-xs text-[#1e242b]/60">{m.email}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div>{m.voice_part_display}</div>
                        <div className="text-[#1e242b]/55">{m.registration_number || "—"}</div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={m.role}
                          onChange={(e) => handleRoleChange(m.id, e.target.value)}
                          className="input-field !py-1 !px-2 !text-xs !w-36"
                        >
                          <option value="member">Member</option>
                          <option value="teacher">Teacher / Trainer</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        {m.is_approved ? (
                          <span className="badge bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3 h-3" /> Approved
                          </span>
                        ) : (
                          <span className="badge bg-amber-100 text-amber-800">
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap no-print">
                        {!m.is_approved ? (
                          <button
                            onClick={() => handleMemberAction(m.id, "approve", `Approved ${m.full_name}.`)}
                            className="btn-primary !py-1 !px-2.5 !text-xs"
                          >
                            <UserCheck className="w-3.5 h-3.5" /> Approve
                          </button>
                        ) : (
                          <button
                            onClick={() => handleMemberAction(m.id, "suspend", `Revoked access for ${m.full_name}.`)}
                            className="btn-outline !py-1 !px-2.5 !text-xs"
                          >
                            <UserX className="w-3.5 h-3.5" /> Suspend
                          </button>
                        )}
                        <button
                          onClick={() => deleteItem(`/auth/members/${m.id}/`, "member")}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer inline-flex align-middle"
                          title="Delete member"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MUSIC NOTES */}
        {tab === "notes" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={(e) => submitForm(e, "/music-notes/", noteForm, () => setNoteForm(EMPTY_NOTE), "Music note")}
              className="choir-card p-5 space-y-3 h-fit"
            >
              <h3 className="font-display text-2xl font-bold text-[#0f2544]">Upload Music Note</h3>
              <input className="input-field" required placeholder="Song / Score Title *" value={noteForm.title} onChange={(e) => setNoteForm((p) => ({ ...p, title: e.target.value }))} />
              <input className="input-field" placeholder="Composer / Arranger" value={noteForm.composer} onChange={(e) => setNoteForm((p) => ({ ...p, composer: e.target.value }))} />
              <div className="grid grid-cols-2 gap-2">
                <select className="input-field" value={noteForm.notation_type} onChange={(e) => setNoteForm((p) => ({ ...p, notation_type: e.target.value }))}>
                  <option value="staff">Staff Notation</option>
                  <option value="solfa">Tonic Sol-fa</option>
                  <option value="chords">Lyrics &amp; Chords</option>
                  <option value="training">Training Guide</option>
                </select>
                <select className="input-field" value={noteForm.voice_part} onChange={(e) => setNoteForm((p) => ({ ...p, voice_part: e.target.value }))}>
                  <option value="full">Full SATB</option>
                  <option value="soprano">Soprano</option>
                  <option value="alto">Alto</option>
                  <option value="tenor">Tenor</option>
                  <option value="bass">Bass</option>
                  <option value="instrumental">Instrumental</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input className="input-field" placeholder="Key (e.g. G Major)" value={noteForm.key_signature} onChange={(e) => setNoteForm((p) => ({ ...p, key_signature: e.target.value }))} />
                <input className="input-field" placeholder="Tempo (e.g. 92 BPM)" value={noteForm.tempo} onChange={(e) => setNoteForm((p) => ({ ...p, tempo: e.target.value }))} />
              </div>
              <input className="input-field" placeholder="Category (e.g. Offertory, Marian)" value={noteForm.liturgical_category} onChange={(e) => setNoteForm((p) => ({ ...p, liturgical_category: e.target.value }))} />
              <textarea rows={2} className="input-field" placeholder="Trainer tips / breathing notes" value={noteForm.teaching_notes} onChange={(e) => setNoteForm((p) => ({ ...p, teaching_notes: e.target.value }))} />
              <FileDropzone
                label="Score File"
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.mid,.midi,.xml,.musicxml"
                file={noteForm.note_file}
                onChange={(f) => setNoteForm((p) => ({ ...p, note_file: f }))}
                required
                hint="PDF, DOC, PNG, MID, or MusicXML"
              />
              <ProgressBar />
              <button disabled={busy} className="btn-primary w-full"><Upload className="w-4 h-4" /> Upload Note</button>
            </form>

            <div className="lg:col-span-2 choir-card divide-y divide-[#e7e0d2]">
              {notes.map((n) => (
                <div key={n.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-[#0f2544]">{n.title}</div>
                    <div className="text-xs text-[#1e242b]/65">{n.notation_type_display} • {n.voice_part_display} • {n.download_count} downloads</div>
                  </div>
                  <button onClick={() => deleteItem(`/music-notes/${n.id}/`, "music note")} className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* RECORDINGS */}
        {tab === "recordings" && isAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={(e) => submitForm(e, "/recordings/", recForm, () => setRecForm(EMPTY_REC), "Recording")}
              className="choir-card p-5 space-y-3 h-fit"
            >
              <h3 className="font-display text-2xl font-bold text-[#0f2544]">Upload Audio Recording</h3>
              <input className="input-field" required placeholder="Song Title *" value={recForm.title} onChange={(e) => setRecForm((p) => ({ ...p, title: e.target.value }))} />
              <input className="input-field" placeholder="Composer / Arranger" value={recForm.composer} onChange={(e) => setRecForm((p) => ({ ...p, composer: e.target.value }))} />
              <div className="grid grid-cols-2 gap-2">
                <select className="input-field" value={recForm.category} onChange={(e) => setRecForm((p) => ({ ...p, category: e.target.value }))}>
                  <option value="entrance">Entrance</option>
                  <option value="mass_parts">Mass Parts</option>
                  <option value="offertory">Offertory</option>
                  <option value="communion">Communion</option>
                  <option value="thanksgiving">Thanksgiving</option>
                  <option value="marian">Marian Hymn</option>
                  <option value="recessional">Recessional</option>
                  <option value="concert">Concert</option>
                  <option value="rehearsal">Rehearsal Audio</option>
                </select>
                <select className="input-field" value={recForm.voice_focus} onChange={(e) => setRecForm((p) => ({ ...p, voice_focus: e.target.value }))}>
                  <option value="all">Full Choir (SATB)</option>
                  <option value="soprano">Soprano</option>
                  <option value="alto">Alto</option>
                  <option value="tenor">Tenor</option>
                  <option value="bass">Bass</option>
                  <option value="instrumental">Instrumental</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input className="input-field" placeholder="Duration (04:12)" value={recForm.duration} onChange={(e) => setRecForm((p) => ({ ...p, duration: e.target.value }))} />
                <input type="date" className="input-field" value={recForm.recorded_date} onChange={(e) => setRecForm((p) => ({ ...p, recorded_date: e.target.value }))} />
              </div>
              <textarea rows={2} className="input-field" placeholder="Lyrics or recording notes" value={recForm.lyrics_or_notes} onChange={(e) => setRecForm((p) => ({ ...p, lyrics_or_notes: e.target.value }))} />
              <FileDropzone label="Audio File" accept="audio/*" file={recForm.audio_file} onChange={(f) => setRecForm((p) => ({ ...p, audio_file: f }))} required hint="MP3, WAV, M4A, or OGG" />
              <FileDropzone label="Cover Image (optional)" accept="image/*" file={recForm.cover_image} onChange={(f) => setRecForm((p) => ({ ...p, cover_image: f }))} hint="Square PNG/JPG recommended" />
              <label className="flex items-center gap-2 text-xs font-medium"><input type="checkbox" checked={recForm.is_featured} onChange={(e) => setRecForm((p) => ({ ...p, is_featured: e.target.checked }))} /> Feature on Home page</label>
              <ProgressBar />
              <button disabled={busy} className="btn-primary w-full"><Upload className="w-4 h-4" /> Upload Recording</button>
            </form>

            <div className="lg:col-span-2 choir-card divide-y divide-[#e7e0d2]">
              {recordings.map((r) => (
                <div key={r.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-[#0f2544]">{r.title}</div>
                    <div className="text-xs text-[#1e242b]/65">{r.category_display} • {r.voice_focus_display} • {r.download_count} downloads</div>
                  </div>
                  <button onClick={() => deleteItem(`/recordings/${r.id}/`, "recording")} className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VIDEOS */}
        {tab === "videos" && isAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={(e) => submitForm(e, "/videos/", vidForm, () => setVidForm(EMPTY_VID), "Music video")}
              className="choir-card p-5 space-y-3 h-fit"
            >
              <h3 className="font-display text-2xl font-bold text-[#0f2544]">Upload Music Video</h3>
              <input className="input-field" required placeholder="Video Title *" value={vidForm.title} onChange={(e) => setVidForm((p) => ({ ...p, title: e.target.value }))} />
              <select className="input-field" value={vidForm.category} onChange={(e) => setVidForm((p) => ({ ...p, category: e.target.value }))}>
                <option value="music_video">Official Music Video</option>
                <option value="live_mass">Live Mass Performance</option>
                <option value="concert">Concert / Festival</option>
                <option value="rehearsal">Rehearsal Highlight</option>
                <option value="short">Short Clip / Promo</option>
              </select>
              <input className="input-field" placeholder="Shoot Location" value={vidForm.location} onChange={(e) => setVidForm((p) => ({ ...p, location: e.target.value }))} />
              <input type="date" className="input-field" value={vidForm.shoot_date} onChange={(e) => setVidForm((p) => ({ ...p, shoot_date: e.target.value }))} />
              <input className="input-field" placeholder="External Link (YouTube/Vimeo, optional)" value={vidForm.external_url} onChange={(e) => setVidForm((p) => ({ ...p, external_url: e.target.value }))} />
              <textarea rows={2} className="input-field" placeholder="Description" value={vidForm.description} onChange={(e) => setVidForm((p) => ({ ...p, description: e.target.value }))} />
              <FileDropzone label="Video File (optional if link given)" accept="video/*" file={vidForm.video_file} onChange={(f) => setVidForm((p) => ({ ...p, video_file: f }))} hint="MP4, WebM, or MOV" />
              <FileDropzone label="Thumbnail Image" accept="image/*" file={vidForm.thumbnail} onChange={(f) => setVidForm((p) => ({ ...p, thumbnail: f }))} hint="16:9 image recommended" />
              <ProgressBar />
              <button disabled={busy} className="btn-primary w-full"><Upload className="w-4 h-4" /> Save Video</button>
            </form>

            <div className="lg:col-span-2 choir-card divide-y divide-[#e7e0d2]">
              {videos.map((v) => (
                <div key={v.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-[#0f2544]">{v.title}</div>
                    <div className="text-xs text-[#1e242b]/65">{v.category_display} • {v.location || "TTU"} • {v.has_downloadable_file ? "Uploaded file" : "External link"}</div>
                  </div>
                  <button onClick={() => deleteItem(`/videos/${v.id}/`, "video")} className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* GALLERY IMAGES */}
        {tab === "images" && isAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={(e) => submitForm(e, "/gallery/", imgForm, () => setImgForm(EMPTY_IMG), "Image")}
              className="choir-card p-5 space-y-3 h-fit"
            >
              <h3 className="font-display text-2xl font-bold text-[#0f2544]">Upload Choir Image</h3>
              <input className="input-field" required placeholder="Photo Title *" value={imgForm.title} onChange={(e) => setImgForm((p) => ({ ...p, title: e.target.value }))} />
              <select className="input-field" value={imgForm.album} onChange={(e) => setImgForm((p) => ({ ...p, album: e.target.value }))}>
                <option value="mass">Mass &amp; Liturgy</option>
                <option value="rehearsal">Rehearsals</option>
                <option value="concert">Concerts &amp; Shoots</option>
                <option value="retreat">Retreats &amp; Outings</option>
                <option value="leadership">Choir Leadership</option>
                <option value="portrait">Group Portraits</option>
              </select>
              <input className="input-field" placeholder="Location" value={imgForm.location} onChange={(e) => setImgForm((p) => ({ ...p, location: e.target.value }))} />
              <input type="date" className="input-field" value={imgForm.taken_date} onChange={(e) => setImgForm((p) => ({ ...p, taken_date: e.target.value }))} />
              <textarea rows={2} className="input-field" placeholder="Caption" value={imgForm.caption} onChange={(e) => setImgForm((p) => ({ ...p, caption: e.target.value }))} />
              <FileDropzone label="Image File" accept="image/*" file={imgForm.image} onChange={(f) => setImgForm((p) => ({ ...p, image: f }))} required hint="JPG, PNG, or WebP" />
              <ProgressBar />
              <button disabled={busy} className="btn-primary w-full"><Upload className="w-4 h-4" /> Upload Image</button>
            </form>

            <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-4">
              {images.map((img) => (
                <div key={img.id} className="choir-card overflow-hidden">
                  <img src={img.image_url} alt={img.title} className="aspect-[4/3] w-full object-cover" />
                  <div className="p-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#0f2544] truncate">{img.title}</span>
                    <button onClick={() => deleteItem(`/gallery/${img.id}/`, "image")} className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* EVENTS (Create + Inline Edit) */}
        {tab === "events" && isAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={(e) =>
                submitForm(e, "/events/", evForm, () => { setEvForm(EMPTY_EV); setEditingEvId(null); }, "Event", editingEvId)
              }
              className="choir-card p-5 space-y-3 h-fit"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-bold text-[#0f2544]">
                  {editingEvId ? "Edit Event" : "Post Event Update"}
                </h3>
                {editingEvId && (
                  <button type="button" onClick={() => { setEvForm(EMPTY_EV); setEditingEvId(null); }} className="text-xs text-[#a87e28] font-semibold cursor-pointer">
                    Cancel
                  </button>
                )}
              </div>
              <input className="input-field" required placeholder="Event Title *" value={evForm.title} onChange={(e) => setEvForm((p) => ({ ...p, title: e.target.value }))} />
              <select className="input-field" value={evForm.category} onChange={(e) => setEvForm((p) => ({ ...p, category: e.target.value }))}>
                <option value="mass">Mass Animation</option>
                <option value="concert">Choir Concert</option>
                <option value="rehearsal">Special Rehearsal</option>
                <option value="retreat">Retreat / Outing</option>
                <option value="meeting">Choir Meeting</option>
                <option value="festival">Music Festival</option>
                <option value="outreach">Community Outreach</option>
              </select>
              <input type="date" required className="input-field" value={evForm.event_date} onChange={(e) => setEvForm((p) => ({ ...p, event_date: e.target.value }))} />
              <div className="grid grid-cols-2 gap-2">
                <input type="time" className="input-field" value={evForm.start_time} onChange={(e) => setEvForm((p) => ({ ...p, start_time: e.target.value }))} />
                <input type="time" className="input-field" value={evForm.end_time} onChange={(e) => setEvForm((p) => ({ ...p, end_time: e.target.value }))} />
              </div>
              <input className="input-field" required placeholder="Venue *" value={evForm.venue} onChange={(e) => setEvForm((p) => ({ ...p, venue: e.target.value }))} />
              <textarea rows={3} required className="input-field" placeholder="Event details *" value={evForm.description} onChange={(e) => setEvForm((p) => ({ ...p, description: e.target.value }))} />
              <label className="flex items-center gap-2 text-xs font-medium"><input type="checkbox" checked={evForm.is_pinned} onChange={(e) => setEvForm((p) => ({ ...p, is_pinned: e.target.checked }))} /> Pin to top of noticeboard</label>
              <button disabled={busy} className="btn-primary w-full"><CalendarDays className="w-4 h-4" /> {editingEvId ? "Save Changes" : "Publish Event"}</button>
            </form>

            <div className="lg:col-span-2 choir-card divide-y divide-[#e7e0d2]">
              {events.map((ev) => (
                <div key={ev.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-[#0f2544]">{ev.title}</div>
                    <div className="text-xs text-[#1e242b]/65">
                      {formatDate(ev.event_date)} • {ev.venue} • {ev.rsvp_count || 0} RSVP{ev.rsvp_count === 1 ? "" : "s"}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingEvId(ev.id);
                        setEvForm({
                          title: ev.title,
                          category: ev.category,
                          event_date: ev.event_date,
                          start_time: ev.start_time || "",
                          end_time: ev.end_time || "",
                          venue: ev.venue,
                          description: ev.description,
                          is_pinned: ev.is_pinned,
                          is_published: ev.is_published,
                          poster: null,
                        });
                      }}
                      className="p-2 text-[#0f2544] hover:bg-[#f3efe6] rounded-lg cursor-pointer"
                      title="Edit event"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => deleteItem(`/events/${ev.id}/`, "event")} className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PRACTICE SCHEDULE (Create + Inline Edit) */}
        {tab === "schedule" && isAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={(e) =>
                submitForm(e, "/practice-schedules/", schForm, () => { setSchForm(EMPTY_SCH); setEditingSchId(null); }, "Practice slot", editingSchId)
              }
              className="choir-card p-5 space-y-3 h-fit"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-bold text-[#0f2544]">
                  {editingSchId ? "Edit Practice Slot" : "Add Practice Day / Time"}
                </h3>
                {editingSchId && (
                  <button type="button" onClick={() => { setSchForm(EMPTY_SCH); setEditingSchId(null); }} className="text-xs text-[#a87e28] font-semibold cursor-pointer">
                    Cancel
                  </button>
                )}
              </div>
              <select className="input-field" value={schForm.day_of_week} onChange={(e) => setSchForm((p) => ({ ...p, day_of_week: e.target.value }))}>
                {["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map((d) => (
                  <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="time" required className="input-field" value={schForm.start_time} onChange={(e) => setSchForm((p) => ({ ...p, start_time: e.target.value }))} />
                <input type="time" required className="input-field" value={schForm.end_time} onChange={(e) => setSchForm((p) => ({ ...p, end_time: e.target.value }))} />
              </div>
              <input className="input-field" required placeholder="Venue *" value={schForm.venue} onChange={(e) => setSchForm((p) => ({ ...p, venue: e.target.value }))} />
              <input className="input-field" required placeholder="Focus (e.g. Full Choir SATB) *" value={schForm.focus} onChange={(e) => setSchForm((p) => ({ ...p, focus: e.target.value }))} />
              <input className="input-field" placeholder="Trainer / Leader Name" value={schForm.trainer_name} onChange={(e) => setSchForm((p) => ({ ...p, trainer_name: e.target.value }))} />
              <textarea rows={2} className="input-field" placeholder="Special notice or update" value={schForm.notice} onChange={(e) => setSchForm((p) => ({ ...p, notice: e.target.value }))} />
              <button disabled={busy} className="btn-primary w-full"><Clock className="w-4 h-4" /> {editingSchId ? "Save Changes" : "Save Practice Slot"}</button>
            </form>

            <div className="lg:col-span-2 choir-card divide-y divide-[#e7e0d2]">
              {schedules.map((s) => (
                <div key={s.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-[#0f2544]">{s.day_display}: {s.focus}</div>
                    <div className="text-xs text-[#1e242b]/65">{formatTime(s.start_time)} – {formatTime(s.end_time)} • {s.venue}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingSchId(s.id);
                        setSchForm({
                          day_of_week: s.day_of_week,
                          start_time: s.start_time,
                          end_time: s.end_time,
                          venue: s.venue,
                          focus: s.focus,
                          trainer_name: s.trainer_name || "",
                          notice: s.notice || "",
                          is_active: s.is_active,
                        });
                      }}
                      className="p-2 text-[#0f2544] hover:bg-[#f3efe6] rounded-lg cursor-pointer"
                      title="Edit practice slot"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => deleteItem(`/practice-schedules/${s.id}/`, "practice slot")} className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* LEADERS (Create + Inline Edit) */}
        {tab === "leaders" && isAdmin && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={(e) =>
                submitForm(e, "/leaders/", ldForm, () => { setLdForm(EMPTY_LD); setEditingLdId(null); }, "Leader", editingLdId)
              }
              className="choir-card p-5 space-y-3 h-fit"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-bold text-[#0f2544]">
                  {editingLdId ? "Edit Leader" : "Add Serving Leader"}
                </h3>
                {editingLdId && (
                  <button type="button" onClick={() => { setLdForm(EMPTY_LD); setEditingLdId(null); }} className="text-xs text-[#a87e28] font-semibold cursor-pointer">
                    Cancel
                  </button>
                )}
              </div>
              <input className="input-field" required placeholder="Full Name *" value={ldForm.full_name} onChange={(e) => setLdForm((p) => ({ ...p, full_name: e.target.value }))} />
              <input className="input-field" required placeholder="Title (e.g. Chairperson) *" value={ldForm.title} onChange={(e) => setLdForm((p) => ({ ...p, title: e.target.value }))} />
              <div className="grid grid-cols-2 gap-2">
                <input className="input-field" placeholder="Term (2026/2027)" value={ldForm.term} onChange={(e) => setLdForm((p) => ({ ...p, term: e.target.value }))} />
                <input className="input-field" placeholder="Voice Part" value={ldForm.voice_part} onChange={(e) => setLdForm((p) => ({ ...p, voice_part: e.target.value }))} />
              </div>
              <input className="input-field" placeholder="Phone (optional)" value={ldForm.phone_number} onChange={(e) => setLdForm((p) => ({ ...p, phone_number: e.target.value }))} />
              <input className="input-field" placeholder="Email (optional)" value={ldForm.email} onChange={(e) => setLdForm((p) => ({ ...p, email: e.target.value }))} />
              <textarea rows={2} className="input-field" placeholder="Short bio" value={ldForm.bio} onChange={(e) => setLdForm((p) => ({ ...p, bio: e.target.value }))} />
              <FileDropzone label="Leader Photo (optional)" accept="image/*" file={ldForm.photo} onChange={(f) => setLdForm((p) => ({ ...p, photo: f }))} hint="Square portrait recommended" />
              <button disabled={busy} className="btn-primary w-full"><ShieldCheck className="w-4 h-4" /> {editingLdId ? "Save Changes" : "Save Leader"}</button>
            </form>

            <div className="lg:col-span-2 choir-card divide-y divide-[#e7e0d2]">
              {leaders.map((l) => (
                <div key={l.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-[#0f2544]">{l.full_name} — <span className="text-[#a87e28]">{l.title}</span></div>
                    <div className="text-xs text-[#1e242b]/65">{l.term} • {l.voice_part || "Choir Leadership"}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingLdId(l.id);
                        setLdForm({
                          full_name: l.full_name,
                          title: l.title,
                          term: l.term,
                          voice_part: l.voice_part || "",
                          bio: l.bio || "",
                          phone_number: l.phone_number || "",
                          email: l.email || "",
                          display_order: l.display_order || 1,
                          is_current: l.is_current,
                          photo: null,
                        });
                      }}
                      className="p-2 text-[#0f2544] hover:bg-[#f3efe6] rounded-lg cursor-pointer"
                      title="Edit leader"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => deleteItem(`/leaders/${l.id}/`, "leader")} className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Add Member Manually Modal */}
      {showAddMember && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowAddMember(false)}
        >
          <form
            onSubmit={handleCreateMember}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl animate-modal-in max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-3xl font-bold text-[#0f2544]">Add Choir Member</h3>
              <button type="button" onClick={() => setShowAddMember(false)} className="p-1.5 rounded-lg hover:bg-[#f3efe6] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input className="input-field sm:col-span-2" required placeholder="Full Name *" value={newMemberForm.full_name} onChange={(e) => setNewMemberForm((p) => ({ ...p, full_name: e.target.value }))} />
              <input className="input-field" required placeholder="Username *" value={newMemberForm.username} onChange={(e) => setNewMemberForm((p) => ({ ...p, username: e.target.value }))} />
              <input className="input-field" required type="email" placeholder="Email *" value={newMemberForm.email} onChange={(e) => setNewMemberForm((p) => ({ ...p, email: e.target.value }))} />
              <input className="input-field" required type="password" minLength={8} placeholder="Password (min 8) *" value={newMemberForm.password} onChange={(e) => setNewMemberForm((p) => ({ ...p, password: e.target.value }))} />
              <select className="input-field" value={newMemberForm.voice_part} onChange={(e) => setNewMemberForm((p) => ({ ...p, voice_part: e.target.value }))}>
                {VOICE_PART_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <select className="input-field" value={newMemberForm.role} onChange={(e) => setNewMemberForm((p) => ({ ...p, role: e.target.value }))}>
                <option value="member">Member</option>
                <option value="teacher">Teacher / Trainer</option>
                <option value="admin">Admin</option>
              </select>
              <input className="input-field" placeholder="Reg No. (optional)" value={newMemberForm.registration_number} onChange={(e) => setNewMemberForm((p) => ({ ...p, registration_number: e.target.value }))} />
              <input className="input-field" placeholder="Phone (optional)" value={newMemberForm.phone_number} onChange={(e) => setNewMemberForm((p) => ({ ...p, phone_number: e.target.value }))} />
              <input className="input-field" placeholder="Year of Study" value={newMemberForm.year_of_study} onChange={(e) => setNewMemberForm((p) => ({ ...p, year_of_study: e.target.value }))} />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium">
              <input type="checkbox" checked={newMemberForm.is_approved} onChange={(e) => setNewMemberForm((p) => ({ ...p, is_approved: e.target.checked }))} />
              Approve immediately so member can log in right away
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddMember(false)} className="btn-outline">Cancel</button>
              <button type="submit" disabled={busy} className="btn-primary">Create Member</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
