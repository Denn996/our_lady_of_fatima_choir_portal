import { Heart } from "lucide-react";
import { useBookmarks } from "../context/BookmarksContext";

export function BookmarkButton({ itemType, objectId, label, className = "" }) {
  const { isSaved, toggleBookmark } = useBookmarks();
  const saved = isSaved(itemType, objectId);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        toggleBookmark(itemType, objectId, label);
      }}
      title={saved ? "Remove from saved favorites" : "Save to favorites"}
      aria-label={saved ? "Remove from saved favorites" : "Save to favorites"}
      className={`p-2 rounded-lg border transition cursor-pointer ${
        saved
          ? "bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100"
          : "bg-white border-[#e7e0d2] text-[#1e242b]/45 hover:text-rose-500 hover:border-rose-200"
      } ${className}`}
    >
      <Heart className={`w-4 h-4 ${saved ? "fill-current" : ""}`} />
    </button>
  );
}
