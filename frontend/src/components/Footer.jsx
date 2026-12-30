import { Link } from "react-router-dom";
import { MapPin, Clock, Music2 } from "lucide-react";
import { ChoirLogo } from "./ChoirLogo";
import { useAuth } from "../context/AuthContext";

export function Footer() {
  const { isAuthenticated } = useAuth();

  return (
    <footer className="bg-[#09172b] text-[#faf8f4]/85 border-t border-[#c89b3c]/30 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <div className="flex items-center gap-3 mb-4">
              <ChoirLogo className="w-10 h-10" />
              <div>
                <div className="font-display text-xl font-bold text-[#faf8f4]">
                  Our Lady of Fatima Choir
                </div>
                <div className="text-[11px] uppercase tracking-[0.16em] text-[#e0b85a] font-semibold">
                  Taita Taveta University
                </div>
              </div>
            </div>
            <p className="text-sm text-[#faf8f4]/70 leading-relaxed max-w-sm">
              Singing with one heart and voice in liturgical ministry, fellowship,
              and sacred musical excellence across Taita Taveta University.
            </p>
          </div>

          <div>
            <h4 className="font-display text-lg text-[#e0b85a] font-semibold mb-4">
              Portal Quick Links
            </h4>
            {isAuthenticated ? (
              <ul className="space-y-2 text-sm">
                <li>
                  <Link to="/music" className="hover:text-[#e0b85a] transition">
                    Music Recordings &amp; Videos
                  </Link>
                </li>
                <li>
                  <Link to="/notes" className="hover:text-[#e0b85a] transition">
                    Sheet Music &amp; Training Notes
                  </Link>
                </li>
                <li>
                  <Link to="/gallery" className="hover:text-[#e0b85a] transition">
                    Choir Photo Gallery
                  </Link>
                </li>
                <li>
                  <Link to="/events" className="hover:text-[#e0b85a] transition">
                    Events &amp; Practice Schedule
                  </Link>
                </li>
                <li>
                  <Link to="/leaders" className="hover:text-[#e0b85a] transition">
                    Serving Choir Leaders
                  </Link>
                </li>
              </ul>
            ) : null}
          </div>

          <div>
            <h4 className="font-display text-lg text-[#e0b85a] font-semibold mb-4">
              Rehearsals &amp; Ministry
            </h4>
            <ul className="space-y-3 text-sm text-[#faf8f4]/75">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#e0b85a] shrink-0 mt-0.5" />
                <span>Taita Taveta University (AB2-003) &amp; St. Augustine Chaplaincy Catholic Church, Vindo Parish</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#e0b85a] shrink-0 mt-0.5" />
                <span>Tue &amp; Fri: 7:30–9:00 PM • Sat: 2:00–5:00 PM</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Music2 className="w-4 h-4 text-[#e0b85a] shrink-0 mt-0.5" />
                <span>Sunday Mass Animation: 10:30 AM</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#faf8f4]/55">
          <span>
            &copy; {new Date().getFullYear()} Our Lady of Fatima Taita Taveta
            University Choir.
          </span>
          <span>
            Developed by Gitau Dennis Njoroge, Software Developer &amp; Network Engineer
          </span>
        </div>
      </div>
    </footer>
  );
}
