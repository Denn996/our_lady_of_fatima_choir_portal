import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, extractErrorMessage } from "../api/client";
import { useAuth } from "./AuthContext";
import { useToast } from "./ToastContext";

const BookmarksContext = createContext(null);

const EMPTY_IDS = { recording: [], video: [], note: [], image: [] };

export function BookmarksProvider({ children }) {
  const { isApproved } = useAuth();
  const { showToast } = useToast();
  const [ids, setIds] = useState(EMPTY_IDS);
  const [savedData, setSavedData] = useState({
    recordings: [],
    videos: [],
    music_notes: [],
    images: [],
  });

  const refreshBookmarks = useCallback(async () => {
    if (!isApproved) {
      setIds(EMPTY_IDS);
      setSavedData({ recordings: [], videos: [], music_notes: [], images: [] });
      return;
    }
    try {
      const res = await api.get("/bookmarks/");
      setIds(res.data.ids || EMPTY_IDS);
      setSavedData({
        recordings: res.data.recordings || [],
        videos: res.data.videos || [],
        music_notes: res.data.music_notes || [],
        images: res.data.images || [],
      });
    } catch {
      // Ignore silently on initial background load
    }
  }, [isApproved]);

  useEffect(() => {
    refreshBookmarks();
  }, [refreshBookmarks]);

  const isSaved = useCallback(
    (itemType, objectId) => Boolean(ids[itemType]?.includes(objectId)),
    [ids]
  );

  const toggleBookmark = useCallback(
    async (itemType, objectId, label = "item") => {
      if (!isApproved) {
        showToast("Log in as an approved choir member to save favorites.", "error");
        return false;
      }
      try {
        const res = await api.post("/bookmarks/toggle/", {
          item_type: itemType,
          object_id: objectId,
        });
        const nowSaved = Boolean(res.data.saved);
        setIds((prev) => {
          const list = new Set(prev[itemType] || []);
          if (nowSaved) list.add(objectId);
          else list.delete(objectId);
          return { ...prev, [itemType]: Array.from(list) };
        });
        showToast(nowSaved ? `Saved "${label}" to your favorites.` : `Removed "${label}" from favorites.`);
        refreshBookmarks();
        return nowSaved;
      } catch (err) {
        showToast(extractErrorMessage(err), "error");
        return false;
      }
    },
    [isApproved, showToast, refreshBookmarks]
  );

  const totalSaved =
    (ids.recording?.length || 0) +
    (ids.video?.length || 0) +
    (ids.note?.length || 0) +
    (ids.image?.length || 0);

  return (
    <BookmarksContext.Provider
      value={{ ids, savedData, totalSaved, isSaved, toggleBookmark, refreshBookmarks }}
    >
      {children}
    </BookmarksContext.Provider>
  );
}

export function useBookmarks() {
  const ctx = useContext(BookmarksContext);
  if (!ctx) throw new Error("useBookmarks must be used inside BookmarksProvider");
  return ctx;
}
