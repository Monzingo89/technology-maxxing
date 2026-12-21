import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  FileText,
  Play,
  Settings2,
} from "lucide-react";
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "../services/firebase";
import {
  draftBlob,
  recordVideoView,
  videoCall,
  type TopicVideo,
  type VideoJob,
} from "../services/videos";
import { mergeVideoFeed } from "../services/videoFeedOrder";
import TopicVideoControls from "./TopicVideoControls";
import "./videos.css";
const viewNumber = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function VideoSlide({
  video,
  root,
  active,
  paused,
  unlocked,
  failed,
  playbackProgress,
  onActivate,
  onToggle,
  onSeek,
}: {
  video: TopicVideo;
  root: React.RefObject<HTMLDivElement | null>;
  active: boolean;
  paused: boolean;
  unlocked: boolean;
  failed: boolean;
  playbackProgress: number;
  onActivate: (id: string) => void;
  onToggle: () => void;
  onSeek: (progress: number) => void;
}) {
  const slide = useRef<HTMLElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onActivate(video.topicId);
      },
      { root: root.current, threshold: 0.65 },
    );
    if (slide.current) observer.observe(slide.current);
    return () => observer.disconnect();
  }, [root, video.topicId, onActivate]);
  return (
    <article
      ref={slide}
      className="video-slide"
      aria-label={`${video.title}, ${video.duration}-second explanation`}
    >
      <button
        className="video-tap-surface"
        aria-label={
          !unlocked
            ? "Learn"
            : `${paused ? "Play" : "Pause"} ${video.title} video`
        }
        tabIndex={active ? 0 : -1}
        onClick={() => {
          if (active) onToggle();
        }}
      >
        {!unlocked && active ? (
          <span className="video-learn-prompt">Learn</span>
        ) : (
          paused &&
          active && (
            <Play className="video-paused-icon" size={36} aria-hidden="true" />
          )
        )}
      </button>
      <div className="video-overlay">
        <span className="video-eyebrow">
          {video.generated ? "AI-generated" : "Topic explanation"}
        </span>
        <h2>{video.title}</h2>
        {!video.watchUrl && <span
          className="video-views"
          aria-label={`${Math.max(0, video.views || 0)} views`}
        >
          {viewNumber.format(Math.max(0, video.views || 0))} Views
        </span>}
        {failed && active && (
          <p role="alert">This video could not load. Try refreshing.</p>
        )}
        <a
          className="video-topic-link"
          href={video.watchUrl ?? `learn/${encodeURIComponent(video.topicId)}/`}
          aria-label={`${video.watchUrl ? "Open" : "Explore"} ${video.title}`}
          title={video.watchUrl ? "Open video page" : "Explore topic"}
        >
          <ArrowUpRight size={20} aria-hidden="true" />
        </a>
        {video.script && (
          <details>
            <summary aria-label="Read transcript" title="Read transcript">
              <FileText size={18} aria-hidden="true" />
            </summary>
            <p>{video.script}</p>
          </details>
        )}
      </div>
      <input
        type="range"
        className="video-progress"
        min={0}
        max={1}
        step={0.001}
        value={active ? playbackProgress : 0}
        disabled={!active || failed}
        aria-label={`Seek ${video.title} video`}
        aria-valuetext={`${Math.round(playbackProgress * video.duration)} of ${video.duration} seconds`}
        style={
          {
            "--video-progress": `${(active ? playbackProgress : 0) * 100}%`,
          } as React.CSSProperties
        }
        onChange={(event) => {
          if (active) onSeek(Number(event.currentTarget.value));
        }}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (active && (event.key === "Home" || event.key === "End")) {
            event.preventDefault();
            onSeek(event.key === "Home" ? 0 : 1);
          }
        }}
      />
    </article>
  );
}

function ReviewJob({ job }: { job: VideoJob }) {
  const [url, setUrl] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    let disposed = false,
      local = "";
    if (job.status === "review" && job.objectPath)
      void draftBlob(job.objectPath)
        .then((blob) => {
          if (!disposed) {
            local = URL.createObjectURL(blob);
            setUrl(local);
          }
        })
        .catch(() =>
          setError(
            "Preview unavailable. Check Storage access and CORS configuration.",
          ),
        );
    return () => {
      disposed = true;
      if (local) URL.revokeObjectURL(local);
    };
  }, [job.status, job.objectPath]);
  async function publish() {
    setBusy(true);
    setError("");
    try {
      await videoCall("publishTopicVideo", { jobId: job.id });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Publishing failed.");
    } finally {
      setBusy(false);
    }
  }
  async function discard() {
    setBusy(true);
    setError("");
    try {
      await videoCall("discardTopicVideo", { jobId: job.id });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not discard draft.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="video-job">
      <strong>{job.topicId}</strong>
      <span>{job.status}</span>
      {job.progress && !["failed", "published"].includes(job.status) && <p role="status">{job.progress}</p>}
      {["queued", "processing", "uploading"].includes(job.status) && job.expiresAt < Date.now() && <p role="alert">This request timed out before a draft was ready. Discard it and try again.</p>}
      {url && <video src={url} controls playsInline preload="metadata" />}
      {job.script && <p>{job.script}</p>}
      {job.status === "review" && (
        <button disabled={busy || !url} onClick={() => void publish()}>
          {busy ? "Publishing…" : "Publish reviewed video"}
        </button>
      )}
      {job.status === "failed" && <p>{job.error}</p>}
      {(["review", "failed"].includes(job.status) ||
        job.expiresAt < Date.now()) && (
        <button disabled={busy} onClick={() => void discard()}>
          Discard unpublished draft
        </button>
      )}
      {error && <p role="alert">{error}</p>}
    </article>
  );
}

export default function VideoFeed({
  owner,
  jobs,
  signedIn = false,
  authReady = true,
  suspended = false,
  onFeedEnd,
  featuredVideos = [],
}: {
  owner: boolean;
  jobs: VideoJob[];
  signedIn?: boolean;
  authReady?: boolean;
  suspended?: boolean;
  onFeedEnd?: () => void;
  featuredVideos?: readonly TopicVideo[];
}) {
  const [remoteVideos, setRemoteVideos] = useState<TopicVideo[]>([]),
    [count, setCount] = useState(6),
    [loading, setLoading] = useState(!!db),
    [error, setError] = useState("");
  const videos = mergeVideoFeed(featuredVideos, remoteVideos);
  const hasMore = remoteVideos.length >= count;
  const feed = useRef<HTMLDivElement>(null),
    sentinel = useRef<HTMLDivElement>(null);
  const endHandled = useRef(false);
  const [manage, setManage] = useState(() => new URLSearchParams(window.location.search).get("studio") === "1");
  // Keep this media element mounted across clips: Safari grants audio permission
  // per element, not just per page. Replacing it would require another gesture.
  const player = useRef<HTMLVideoElement>(null);
  const captionTrack = useRef<HTMLTrackElement>(null);
  const unlockedRef = useRef(false),
    selectedRef = useRef("");
  const [unlocked, setUnlocked] = useState(false);
  const [activeId, setActiveId] = useState("");
  const [paused, setPaused] = useState(true);
  const [failed, setFailed] = useState(false),
    [playbackProgress, setPlaybackProgress] = useState(0);
  const [captions, setCaptions] = useState("");
  const [activeCaption, setActiveCaption] = useState("");
  const syncCaption = useCallback(() => {
    const cues = captionTrack.current?.track.activeCues;
    setActiveCaption(
      Array.from(cues || [])
        .map((cue) => (cue as VTTCue).text)
        .join(" "),
    );
  }, []);
  useEffect(() => {
    const track = captionTrack.current?.track;
    if (!track) return;
    track.mode = "hidden";
    track.addEventListener("cuechange", syncCaption);
    return () => track.removeEventListener("cuechange", syncCaption);
  }, [captions, syncCaption]);
  const [inView, setInView] = useState(true);
  const activeVideo = videos.find((v) => v.topicId === activeId) || videos[0];
  const reportedViews = useRef(new Set<string>());
  useEffect(() => {
    const id = activeVideo?.topicId;
    if (!id || activeVideo?.watchUrl) return;
    let watched = 0,
      lastTime = -1;
    // Sample actual advancing playback, not currentTime: seeking, buffering,
    // hidden tabs, and pauses do not qualify as three seconds of watching.
    const timer = window.setInterval(() => {
      const media = player.current;
      const current = media?.currentTime ?? -1;
      const delta = current - lastTime;
      if (
        media &&
        !media.paused &&
        !media.seeking &&
        media.readyState >= 2 &&
        inView &&
        !(owner && manage) &&
        !suspended &&
        !document.hidden &&
        lastTime >= 0 &&
        delta > 0 &&
        delta < 1
      )
        watched += Math.min(delta, 0.25);
      lastTime = current;
      const key = `${id}:${new Date().toISOString().slice(0, 10)}`;
      if (watched >= 3 && !reportedViews.current.has(key)) {
        reportedViews.current.add(key);
        void recordVideoView(id);
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [activeVideo?.topicId, activeVideo?.watchUrl, inView, suspended, owner, manage]);
  const activate = useCallback((id: string) => {
    if (selectedRef.current === id) return;
    selectedRef.current = id;
    setActiveId(id);
    setPlaybackProgress(0);
    setFailed(false);
    setPaused(!unlockedRef.current);
  }, []);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.25 },
    );
    if (feed.current) observer.observe(feed.current);
    return () => observer.disconnect();
  }, [!!videos.length]);
  useEffect(() => {
    setActiveCaption("");
    if (!activeVideo?.captions) {
      setCaptions("");
      return;
    }
    const url = URL.createObjectURL(
      new Blob([activeVideo.captions], { type: "text/vtt" }),
    );
    setCaptions(url);
    return () => URL.revokeObjectURL(url);
  }, [activeVideo?.captions]);
  useEffect(() => {
    let disposed = false;
    const sync = () => {
      const media = player.current;
      if (!media) return;
      if (
        unlockedRef.current &&
        !paused &&
        !(owner && manage) &&
        inView &&
        !suspended &&
        !document.hidden
      ) {
        void media.play().catch((error: DOMException) => {
          if (!disposed && error.name !== "AbortError") setPaused(true);
        });
      } else media.pause();
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", sync);
    };
  }, [activeVideo?.url, paused, inView, unlocked, suspended, owner, manage]);
  function togglePlayback() {
    const media = player.current;
    if (!media) return;
    if (!unlockedRef.current || media.paused) {
      unlockedRef.current = true;
      setUnlocked(true);
      media.muted = false;
      // Play on the same element, synchronously inside the initial gesture.
      void media
        .play()
        .then(() => setPaused(false))
        .catch(() => setPaused(true));
    } else {
      setPaused(true);
      media.pause();
    }
  }
  function seekVideo(progress: number) {
    const media = player.current;
    if (!media || !Number.isFinite(media.duration) || media.duration <= 0)
      return;
    const next = Math.max(0, Math.min(1, progress));
    // Do not trigger the loop boundary when scrubbing to the final frame.
    media.currentTime = Math.min(
      next * media.duration,
      Math.max(0, media.duration - 0.05),
    );
    setPlaybackProgress(next);
  }
  useEffect(() => {
    if (!db) return;
    setLoading(true);
    return onSnapshot(
      query(
        collection(db, "topicVideos"),
        orderBy("publishedAt", "desc"),
        limit(count),
      ),
      (snapshot) => {
        setRemoteVideos(snapshot.docs.map((d) => d.data() as TopicVideo));
        setLoading(false);
        setError("");
      },
      () => {
        setError("Videos are temporarily unavailable. Please try again later.");
        setLoading(false);
      },
    );
  }, [count]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading && hasMore)
          setCount((n) => n + 6);
      },
      { root: feed.current, rootMargin: "400px" },
    );
    if (sentinel.current) observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [loading, hasMore]);
  useEffect(() => {
    // Prefetching and finishing are separate: never redirect while the last
    // video is still being watched, or while auth/data is loading or unavailable.
    if (
      !authReady ||
      loading ||
      error ||
      !videos.length ||
      hasMore ||
      !onFeedEnd
    )
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !endHandled.current) {
          endHandled.current = true;
          onFeedEnd();
        }
      },
      { root: feed.current, threshold: 0.65 },
    );
    if (sentinel.current) observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [authReady, signedIn, loading, error, videos.length, hasMore, onFeedEnd]);
  return (
    <section
      className={`video-page${videos.length && !manage ? " immersive-feed" : ""}`}
      aria-label="Topic videos"
    >
      {!!videos.length && (
        <nav className="video-feed-nav" aria-label="Video navigation">
          <a href="#library" aria-label="Library" title="Library">
            <ArrowLeft size={20} aria-hidden="true" />
          </a>
          {owner && (
            <button
              onClick={() => setManage(!manage)}
              aria-label={manage ? "Watch videos" : "Manage videos"}
              title={manage ? "Watch videos" : "Manage videos"}
            >
              {manage ? (
                <Play size={20} aria-hidden="true" />
              ) : (
                <Settings2 size={20} aria-hidden="true" />
              )}
            </button>
          )}
        </nav>
      )}
      <div className="video-page-heading">
        <div>
          <span className="video-eyebrow">TECHNOLOGY, ONE IDEA AT A TIME</span>
          <h1>Learn in 1 minute.</h1>
        </div>
        {owner && <button onClick={() => setManage(!manage)}>{manage ? "Watch videos" : "Open video studio"}</button>}
        <a href="#library">Browse all topics →</a>
      </div>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {!videos.length ? (
        <div className="video-empty">
          <div className="video-empty-art" aria-hidden="true">
            ▶
          </div>
          <h2>
            {loading
              ? "Loading videos…"
              : "The first explanations are on their way."}
          </h2>
          <p>
            Technical explanations and everyday analogies, brought to life in 59
            seconds each.
          </p>
          <a href="#library">Explore the library</a>
        </div>
      ) : (
        <div hidden={owner && manage}>
          <p className="video-scroll-hint">
            Swipe for the next idea. Tap the video to play or pause.
          </p>
          <div className="video-player-frame">
            <video
              ref={player}
              className={`video-shared-player${activeVideo?.watchUrl ? " video-fit-portrait" : ""}`}
              poster={activeVideo?.poster}
              src={activeVideo?.url}
              muted={!unlocked}
              loop={hasMore || activeVideo?.topicId !== videos.at(-1)?.topicId}
              onEnded={() => {
                if (authReady && !loading && !error && !hasMore && activeVideo?.topicId === videos.at(-1)?.topicId)
                  onFeedEnd?.();
              }}
              playsInline
              preload="auto"
              crossOrigin="anonymous"
              onError={() => setFailed(true)}
              onPlay={() => {
                setPaused(false);
                setFailed(false);
              }}
              onTimeUpdate={(event) => {
                const media = event.currentTarget;
                setPlaybackProgress(
                  Number.isFinite(media.duration) && media.duration > 0
                    ? media.currentTime / media.duration
                    : 0,
                );
              }}
              onEmptied={() => setPlaybackProgress(0)}
            >
              {captions && (
                <track
                  ref={captionTrack}
                  kind="captions"
                  src={captions}
                  srcLang="en"
                  label="English"
                  default
                  onLoad={(event) => {
                    event.currentTarget.track.mode = "hidden";
                    syncCaption();
                  }}
                />
              )}
            </video>
            {activeCaption && (
              <p className="video-active-caption" aria-hidden="true">
                {activeCaption}
              </p>
            )}
            <div
              className="video-feed"
              ref={feed}
              tabIndex={0}
              aria-label="Swipeable video feed"
            >
              {videos.map((v) => (
                <VideoSlide
                  key={v.topicId}
                  video={v}
                  root={feed}
                  active={v.topicId === activeVideo?.topicId}
                  paused={paused}
                  unlocked={unlocked}
                  failed={failed}
                  playbackProgress={playbackProgress}
                  onActivate={activate}
                  onToggle={togglePlayback}
                  onSeek={seekVideo}
                />
              ))}
              <div
                ref={sentinel}
                className={`video-feed-end${!loading && !hasMore ? " video-feed-finished" : ""}`}
                role="status"
              >
                {loading ? (
                  "Loading…"
                ) : !hasMore ? (
                    <>
                      <h2>You’re caught up.</h2>
                      <p>Help fund the next free explanation.</p>
                      <a href="#support">Support the next video →</a>
                    </>
                ) : (
                  <button onClick={() => setCount((n) => n + 6)}>
                    Load more videos
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {owner && (
        <section className="video-studio" aria-label="Owner video studio">
          <h2>Your video studio</h2>
          <p>
            Generate or upload a 59-second portrait MP4, review it, then publish
            to the feed. Generated videos use your paid API accounts.
          </p>
          <div className="video-starter-grid">
            {[
              ["react", "React"],
              ["docker", "Docker"],
              ["agentic_rag", "Agentic RAG"],
            ].map(([id, name]) => (
              <article key={id}>
                <h3>{name}</h3>
                {featuredVideos.find((v) => v.topicId === id)?.watchUrl ? (
                  <a href={featuredVideos.find((v) => v.topicId === id)?.watchUrl}>Watch in 60 seconds →</a>
                ) : (
                  <TopicVideoControls topicId={id} job={jobs.find((j) => j.topicId === id)} />
                )}
              </article>
            ))}
          </div>
          {jobs
            .filter((j) => !["published", "discarded"].includes(j.status))
            .map((job) => (
              <ReviewJob key={job.id} job={job} />
            ))}
          <a href="#library">Generate a video for another topic →</a>
        </section>
      )}
    </section>
  );
}
