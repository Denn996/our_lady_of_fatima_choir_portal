import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Download,
  Heart,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  UserCircle2,
  X,
} from "lucide-react";
import { ChoirLogo } from "./ChoirLogo";
import { useAuth } from "../context/AuthContext";
import { useBookmarks } from "../context/BookmarksContext";

const MEMBER_NAV_LINKS = [
  { to: "/music", label: "Music & Videos" },
  { to: "/notes", label: "Music Notes" },
  { to: "/gallery", label: "Gallery" },
  { to: "/events", label: "Events & Practice" },
  { to: "/leaders", label: "Leaders" },
];

const NAV_LINKS = [{ to: "/", label: "Home" }, ...MEMBER_NAV_LINKS];

export function Navbar({ onOpenSearch }) {
  const [open, setOpen] = useState(false);
  const { user, isAuthenticated, isAdmin, isTeacher, logout } = useAuth();
  const { totalSaved } = useBookmarks();
  const navigate = useNavigate();
  const visibleNavLinks = isAuthenticated
    ? NAV_LINKS
    : NAV_LINKS.filter((item) => item.to === "/");

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    navigate("/login", { replace: true });
  };

  const linkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? "bg-[#c89b3c]/20 text-[#e0b85a]"
        : "text-[#faf8f4]/85 hover:text-white hover:bg-white/10"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#0f2544]/95 backdrop-blur-md border-b border-[#c89b3c]/30 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 gap-3">
          <Link to="/" className="flex items-center gap-3 min-w-0 shrink-0">
            <ChoirLogo className="w-10 h-10" />
            <div className="leading-tight truncate">
              <div className="font-display text-xl font-bold text-[#faf8f4] tracking-wide truncate">
                Our Lady of Fatima
              </div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-[#e0b85a] font-semibold truncate">
                Taita Taveta University Choir
              </div>
            </div>
          </Link>

          <nav className="hidden xl:flex items-center gap-1">
            {visibleNavLinks.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === "/"} className={linkClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden xl:flex items-center gap-2 shrink-0">
            <button
              onClick={onOpenSearch}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-[#faf8f4]/75 bg-white/8 hover:bg-white/15 border border-white/12 transition cursor-pointer"
              title="Quick search (Ctrl+K)"
            >
              <Search className="w-3.5 h-3.5 text-[#e0b85a]" />
              <span>Search</span>
              <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-black/25 text-[#faf8f4]/60">
                ⌘K
              </kbd>
            </button>

            {isAuthenticated ? (
              <>
                <Link
                  to="/portal?tab=favorites"
                  className="relative p-2 rounded-lg text-[#faf8f4]/80 hover:text-white hover:bg-white/10 transition"
                  title="Saved Favorites"
                >
                  <Heart className="w-4 h-4" />
                  {totalSaved > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#c89b3c] text-[#09172b] text-[9px] font-bold flex items-center justify-center">
                      {totalSaved > 9 ? "9+" : totalSaved}
                    </span>
                  )}
                </Link>
                <Link
                  to="/portal"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-[#faf8f4] bg-white/10 hover:bg-white/15 transition"
                >
                  <Download className="w-4 h-4 text-[#e0b85a]" />
                  Hub
                </Link>
                {(isAdmin || isTeacher) && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold bg-[#c89b3c] text-[#09172b] hover:bg-[#e0b85a] transition"
                  >
                    {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
                    {isAdmin ? "Admin" : "Trainer"}
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  title={`Sign out (${user?.full_name || user?.username})`}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-sm text-[#faf8f4]/80 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-[#faf8f4] hover:bg-white/10 transition"
                >
                  <UserCircle2 className="w-4 h-4 text-[#e0b85a]" />
                  Login
                </Link>
                <Link to="/register" className="btn-gold !py-1.5 !px-3.5">
                  Join Choir
                </Link>
              </>
            )}
          </div>

          <div className="xl:hidden flex items-center gap-1.5">
            <button
              onClick={onOpenSearch}
              className="p-2 rounded-lg text-[#faf8f4] hover:bg-white/10 cursor-pointer"
              aria-label="Open search"
            >
              <Search className="w-5 h-5 text-[#e0b85a]" />
            </button>
            <button
              onClick={() => setOpen((v) => !v)}
              className="p-2 rounded-lg text-[#faf8f4] hover:bg-white/10 cursor-pointer"
              aria-label="Toggle navigation"
            >
              {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <div className="xl:hidden bg-[#09172b] border-t border-[#c89b3c]/25 px-4 py-4 space-y-1.5">
          {visibleNavLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive
                    ? "bg-[#c89b3c]/20 text-[#e0b85a]"
                    : "text-[#faf8f4]/90 hover:bg-white/10"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-3 mt-3 border-t border-white/10 flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/portal"
                  onClick={() => setOpen(false)}
                  className="btn-outline !bg-white/10 !text-white !border-white/20"
                >
                  <Download className="w-4 h-4 text-[#e0b85a]" /> Member Hub
                </Link>
                {(isAdmin || isTeacher) && (
                  <Link
                    to="/admin"
                    onClick={() => setOpen(false)}
                    className="btn-gold"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {isAdmin ? "Admin Control Panel" : "Trainer Notes Panel"}
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="w-full py-2 text-sm text-[#faf8f4]/80 hover:text-white flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> Sign Out ({user?.username})
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="btn-outline !bg-white/10 !text-white !border-white/20"
                >
                  Member Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setOpen(false)}
                  className="btn-gold"
                >
                  Register as Choir Member
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
