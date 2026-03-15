import { useRef, useState, useCallback, FormEvent } from "react";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000";

interface VideoItem {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  embed_url: string;
}

// ── Skeleton slide shown while loading ───────────────────────
const SkeletonSlide = () => (
  <div style={{ height: "100%", width: "100%", scrollSnapAlign: "start", display: "flex", alignItems: "center", justifyContent: "center" }}>
    <div
      style={{
        height: "calc(100% - 100px)",
        aspectRatio: "9 / 16",
        borderRadius: 32,
        background: "linear-gradient(90deg, #111 25%, #222 37%, #111 63%)",
        backgroundSize: "400% 100%",
        animation: "skeleton 1.4s ease infinite",
      }}
    />
  </div>
);

// ── Single video slide ───────────────────────────────────────
const VideoSlide = ({ video }: { video: VideoItem }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);

  return (
    <div
      style={{
        height: "100%",
        width: "100%",
        scrollSnapAlign: "start",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
      }}
    >
      <div
        style={{
          height: "calc(100% - 100px)",
          aspectRatio: "9 / 16",
          borderRadius: 32,
          overflow: "hidden",
          position: "relative",
          background: "#111",
        }}
      >
        {!loaded && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "linear-gradient(90deg, #111 25%, #222 37%, #111 63%)",
              backgroundSize: "400% 100%",
              animation: "skeleton 1.4s ease infinite",
            }}
          />
        )}

        <iframe
          ref={iframeRef}
          src={`${video.embed_url}?autoplay=1&mute=1&controls=1&loop=1&playlist=${video.id}`}
          style={{
            width: "100%",
            height: "100%",
            border: "none",
            opacity: loaded ? 1 : 0,
            transition: "opacity 0.3s ease",
          }}
          allow="autoplay; encrypted-media"
          allowFullScreen
          onLoad={() => setLoaded(true)}
        />

        {/* Title overlay */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            padding: "48px 16px 16px",
            background: "linear-gradient(to top, rgba(0,0,0,0.75) 0%, transparent 100%)",
            color: "#fff",
            fontSize: 13,
            fontWeight: 500,
            lineHeight: 1.4,
            pointerEvents: "none",
          }}
        >
          {video.title}
        </div>
      </div>
    </div>
  );
};

// ── Main page ────────────────────────────────────────────────
const Shorts = () => {
  const [query, setQuery]     = useState("");
  const [videos, setVideos]   = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const fetchVideos = useCallback(async (q: string) => {
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const url = `${API_BASE}/api/videos/search?query=${encodeURIComponent(q.trim())}&max_results=8`;
      const res = await fetch(url);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail ?? `HTTP ${res.status}`);
      }
      const data: { videos: VideoItem[] } = await res.json();
      setVideos(data.videos ?? []);
      setSearched(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    fetchVideos(query);
  };

  return (
    <>
      <style>{`
        @keyframes skeleton {
          0%   { background-position: 200% 0 }
          100% { background-position: -200% 0 }
        }
      `}</style>

      {/* Search bar */}
      <form
        onSubmit={handleSubmit}
        style={{
          position: "fixed",
          top: 16,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 100,
          display: "flex",
          gap: 8,
          width: "min(480px, 90vw)",
        }}
      >
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search learning videos…"
          style={{
            flex: 1,
            padding: "10px 16px",
            borderRadius: 999,
            border: "none",
            background: "rgba(30,30,30,0.92)",
            color: "#fff",
            fontSize: 14,
            outline: "none",
            backdropFilter: "blur(8px)",
          }}
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          style={{
            padding: "10px 20px",
            borderRadius: 999,
            border: "none",
            background: loading ? "#444" : "#6366f1",
            color: "#fff",
            fontWeight: 600,
            fontSize: 14,
            cursor: loading ? "default" : "pointer",
            transition: "background 0.2s",
          }}
        >
          {loading ? "…" : "Search"}
        </button>
      </form>

      {/* Content */}
      <div style={{ height: "100%", width: "100%", overflowY: "scroll", scrollSnapType: "y mandatory" }}>
        {/* Loading skeletons */}
        {loading && Array.from({ length: 3 }).map((_, i) => <SkeletonSlide key={i} />)}

        {/* Error state */}
        {!loading && error && (
          <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#f87171", gap: 12 }}>
            <span style={{ fontSize: 32 }}>⚠️</span>
            <span style={{ fontSize: 14 }}>{error}</span>
            <button
              onClick={() => fetchVideos(query)}
              style={{ padding: "8px 20px", borderRadius: 999, border: "none", background: "#6366f1", color: "#fff", cursor: "pointer" }}
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty state after search */}
        {!loading && !error && searched && videos.length === 0 && (
          <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#888", gap: 8 }}>
            <span style={{ fontSize: 32 }}>🎬</span>
            <span>No videos found for "{query}"</span>
          </div>
        )}

        {/* Prompt state (nothing searched yet) */}
        {!loading && !error && !searched && (
          <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#555", gap: 8 }}>
            <span style={{ fontSize: 40 }}>🎬</span>
            <span style={{ fontSize: 15 }}>Search for a topic to watch learning videos</span>
          </div>
        )}

        {/* Video slides */}
        {!loading && videos.map(v => <VideoSlide key={v.id} video={v} />)}
      </div>
    </>
  );
};

export default Shorts;