import { useEffect, useState } from "react";
import { Mail, Phone, Users } from "lucide-react";
import { api, unwrapResults } from "../api/client";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";

export function LeadersPage() {
  const [leaders, setLeaders] = useState([]);
  const [showPast, setShowPast] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get("/leaders/", { params: showPast ? {} : { current: true } })
      .then((res) => setLeaders(unwrapResults(res.data)))
      .finally(() => setLoading(false));
  }, [showPast]);

  return (
    <div>
      <PageHeader
        eyebrow="Leadership & Service"
        title="Serving Choir Leaders"
        subtitle="Meet the dedicated patron, trainers, executive committee, and section leaders guiding Our Lady of Fatima Taita Taveta University Choir."
        actions={
          <button
            onClick={() => setShowPast((v) => !v)}
            className="btn-outline !bg-white/10 !text-white !border-white/25 hover:!bg-white/15"
          >
            {showPast ? "Show Current Leaders Only" : "Include Past Leaders"}
          </button>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {loading ? (
          <div className="py-16 text-center text-sm text-[#1e242b]/60">Loading leaders…</div>
        ) : leaders.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No choir leaders listed"
            description="Admin can add current serving choir leaders from the control panel."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {leaders.map((leader) => (
              <article key={leader.id} className="choir-card p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-4 mb-4">
                    {leader.photo_url ? (
                      <img
                        src={leader.photo_url}
                        alt={leader.full_name}
                        className="w-18 h-18 rounded-full object-cover border-2 border-[#c89b3c] shrink-0"
                      />
                    ) : (
                      <div className="w-18 h-18 rounded-full bg-gradient-to-br from-[#0f2544] to-[#1e4478] text-[#e0b85a] flex items-center justify-center font-display text-2xl font-bold border-2 border-[#c89b3c]/70 shrink-0">
                        {leader.full_name
                          .split(" ")
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join("")}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-display text-2xl font-bold text-[#0f2544] leading-tight">
                        {leader.full_name}
                      </h3>
                      <p className="text-sm font-semibold text-[#a87e28]">
                        {leader.title}
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        <span className="badge bg-[#f3efe6] text-[#0f2544]">
                          {leader.term}
                        </span>
                        {leader.voice_part && (
                          <span className="badge bg-[#c89b3c]/18 text-[#7a5a14]">
                            {leader.voice_part}
                          </span>
                        )}
                        {!leader.is_current && (
                          <span className="badge bg-slate-200 text-slate-700">
                            Past
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {leader.bio && (
                    <p className="text-sm text-[#1e242b]/75 leading-relaxed">
                      {leader.bio}
                    </p>
                  )}
                </div>

                {(leader.phone_number || leader.email) && (
                  <div className="mt-4 pt-3 border-t border-[#e7e0d2] space-y-1.5 text-xs text-[#1e242b]/70">
                    {leader.phone_number && (
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-[#c89b3c]" />
                        {leader.phone_number}
                      </div>
                    )}
                    {leader.email && (
                      <div className="flex items-center gap-2 truncate">
                        <Mail className="w-3.5 h-3.5 text-[#c89b3c] shrink-0" />
                        <span className="truncate">{leader.email}</span>
                      </div>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
