import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock,
  MapPin,
  Megaphone,
  User,
  Users,
} from "lucide-react";
import { api, extractErrorMessage, unwrapResults } from "../api/client";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { CardSkeletonGrid } from "../components/Skeletons";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatDate, formatTime } from "../utils/format";
import { getNextPractice } from "../utils/schedule";

export function EventsPracticePage() {
  const [schedules, setSchedules] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isApproved } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const loadData = () => {
    setLoading(true);
    Promise.all([api.get("/practice-schedules/"), api.get("/events/")])
      .then(([sRes, eRes]) => {
        setSchedules(unwrapResults(sRes.data));
        setEvents(unwrapResults(eRes.data));
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const nextPractice = useMemo(() => getNextPractice(schedules), [schedules]);

  const handleRsvp = async (ev) => {
    if (!isApproved) {
      showToast("Log in as an approved choir member to RSVP for events.", "error");
      navigate("/login");
      return;
    }
    try {
      const res = await api.post(`/events/${ev.id}/rsvp/`);
      setEvents((prev) =>
        prev.map((item) =>
          item.id === ev.id
            ? {
                ...item,
                user_rsvped: res.data.user_rsvped,
                rsvp_count: res.data.rsvp_count,
              }
            : item
        )
      );
      showToast(res.data.message);
    } catch (err) {
      showToast(extractErrorMessage(err), "error");
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Rehearsals & Calendar"
        title="Events & Practice Updates"
        subtitle="Track weekly rehearsal days and times, RSVP for upcoming Masses and shoots, and save any event directly to your phone calendar."
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
        {/* Live Next Practice Banner */}
        {nextPractice && (
          <div className="rounded-2xl bg-gradient-to-r from-[#0f2544] to-[#1a3a66] text-white p-6 border border-[#c89b3c]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#e0b85a] mb-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Next Upcoming Practice • {nextPractice.countdown}
              </div>
              <h2 className="font-display text-3xl font-bold">
                {nextPractice.slot.day_display}, {formatTime(nextPractice.slot.start_time)} – {formatTime(nextPractice.slot.end_time)}
              </h2>
              <p className="text-sm text-[#faf8f4]/80 mt-1">
                {nextPractice.slot.focus} • <strong>{nextPractice.slot.venue}</strong>
              </p>
            </div>
            {nextPractice.slot.notice && (
              <div className="sm:max-w-xs rounded-xl bg-white/10 border border-white/15 p-3 text-xs text-[#faf8f4]/90 flex items-start gap-2">
                <Megaphone className="w-4 h-4 text-[#e0b85a] shrink-0 mt-0.5" />
                <span>{nextPractice.slot.notice}</span>
              </div>
            )}
          </div>
        )}

        {/* Practice Schedule */}
        <section>
          <div className="mb-6">
            <div className="text-xs uppercase tracking-[0.18em] text-[#a87e28] font-bold mb-1">
              Updated by Admin
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0f2544]">
              Weekly Choir Practice Days &amp; Times
            </h2>
          </div>

          {loading ? (
            <CardSkeletonGrid count={4} cols="grid-cols-1 md:grid-cols-2" />
          ) : schedules.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No practice slots posted"
              description="The admin has not added weekly practice times yet."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {schedules.map((slot) => (
                <div key={slot.id} className="choir-card p-6">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <span className="badge bg-[#0f2544] text-[#e0b85a] mb-2">
                        {slot.day_display}
                      </span>
                      <h3 className="font-display text-2xl font-bold text-[#0f2544]">
                        {slot.focus}
                      </h3>
                    </div>
                    <div className="text-right shrink-0 text-sm font-bold text-[#a87e28]">
                      {formatTime(slot.start_time)}
                      <div className="text-xs font-medium text-[#1e242b]/55">
                        to {formatTime(slot.end_time)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#1e242b]/75 mt-3">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#c89b3c]" />
                      {slot.venue}
                    </span>
                    {slot.trainer_name && (
                      <span className="inline-flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#c89b3c]" />
                        Led by {slot.trainer_name}
                      </span>
                    )}
                  </div>

                  {slot.notice && (
                    <div className="mt-4 rounded-xl bg-[#faf8f4] border border-[#e7e0d2] p-3 text-xs text-[#0f2544] flex items-start gap-2">
                      <Megaphone className="w-4 h-4 text-[#c89b3c] shrink-0 mt-0.5" />
                      <span>{slot.notice}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Events List */}
        <section>
          <div className="mb-6">
            <div className="text-xs uppercase tracking-[0.18em] text-[#a87e28] font-bold mb-1">
              Announcements &amp; Liturgy
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0f2544]">
              Choir Event Updates
            </h2>
          </div>

          {events.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No event updates yet"
              description="Upcoming Masses, concerts, meetings, and retreats will appear here."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {events.map((ev) => (
                <article key={ev.id} className="choir-card overflow-hidden flex flex-col">
                  {ev.poster_url && (
                    <img
                      src={ev.poster_url}
                      alt={ev.title}
                      className="w-full h-44 object-cover border-b border-[#e7e0d2]"
                    />
                  )}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="badge bg-[#c89b3c]/18 text-[#7a5a14]">
                          {ev.category_display}
                        </span>
                        <span className="text-[11px] font-semibold text-[#0f2544]/70 inline-flex items-center gap-1">
                          <Users className="w-3 h-3 text-[#c89b3c]" />
                          {ev.rsvp_count || 0} going
                        </span>
                      </div>
                      <h3 className="font-display text-2xl font-bold text-[#0f2544] leading-snug">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-[#1e242b]/75 mt-2 leading-relaxed">
                        {ev.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[#e7e0d2] space-y-3">
                      <div className="space-y-1 text-xs text-[#1e242b]/75">
                        <div className="flex items-center gap-1.5">
                          <CalendarDays className="w-3.5 h-3.5 text-[#c89b3c]" />
                          {formatDate(ev.event_date)}
                          {ev.start_time ? ` • ${formatTime(ev.start_time)}` : ""}
                          {ev.end_time ? ` – ${formatTime(ev.end_time)}` : ""}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#c89b3c]" />
                          {ev.venue}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleRsvp(ev)}
                          className={
                            ev.user_rsvped
                              ? "btn-gold flex-1 !py-1.5 !px-3 !text-xs"
                              : "btn-primary flex-1 !py-1.5 !px-3 !text-xs"
                          }
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {ev.user_rsvped ? "Attending" : "RSVP Going"}
                        </button>
                        <a
                          href={`/api/events/${ev.id}/ics/`}
                          className="btn-outline !py-1.5 !px-3 !text-xs"
                          title="Add to calendar (.ics)"
                        >
                          <CalendarPlus className="w-3.5 h-3.5" /> Calendar
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
