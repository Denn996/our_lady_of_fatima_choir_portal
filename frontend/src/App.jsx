import { useEffect, useState } from "react";
import { Route, Routes, useNavigate } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { MiniPlayer } from "./components/MiniPlayer";
import { GlobalSearchModal } from "./components/GlobalSearchModal";
import { usePlayer } from "./context/PlayerContext";
import { HomePage } from "./pages/HomePage";
import { MusicPage } from "./pages/MusicPage";
import { MusicNotesPage } from "./pages/MusicNotesPage";
import { GalleryPage } from "./pages/GalleryPage";
import { EventsPracticePage } from "./pages/EventsPracticePage";
import { LeadersPage } from "./pages/LeadersPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { MemberPortalPage } from "./pages/MemberPortalPage";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { useAuth } from "./context/AuthContext";

export default function App() {
  const [searchOpen, setSearchOpen] = useState(false);
  const { currentTrack } = usePlayer();
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const guardProtectedHistoryEntry = () => {
      if (loading) return;

      const protectedPaths = ["/portal", "/admin"];
      if (
        !isAuthenticated &&
        protectedPaths.includes(window.location.pathname)
      ) {
        navigate("/login", {
          replace: true,
          state: { from: { pathname: window.location.pathname } },
        });
      }
    };

    window.addEventListener("popstate", guardProtectedHistoryEntry);
    window.addEventListener("pageshow", guardProtectedHistoryEntry);
    guardProtectedHistoryEntry();

    return () => {
      window.removeEventListener("popstate", guardProtectedHistoryEntry);
      window.removeEventListener("pageshow", guardProtectedHistoryEntry);
    };
  }, [isAuthenticated, loading, navigate]);

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#FAF8F4] text-[#1E242B] ${
        currentTrack ? "pb-24" : ""
      }`}
    >
      <Navbar onOpenSearch={() => setSearchOpen(true)} />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/music" element={<MusicPage />} />
          <Route path="/notes" element={<MusicNotesPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/events" element={<EventsPracticePage />} />
          <Route path="/leaders" element={<LeadersPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/portal"
            element={
              <ProtectedRoute>
                <MemberPortalPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireTeacher>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
      <Footer />
      <MiniPlayer />
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
