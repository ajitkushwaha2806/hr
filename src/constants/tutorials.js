export const TUTORIAL_CATEGORIES = [
  "All",
  "Getting Started",
  "Attendance",
  "Leaves & Advances",
  "Payroll & Team",
];

/**
 * Scalable Tutorial Video Registry
 * --------------------------------
 * Add new videos by appending an object to TUTORIAL_VIDEOS.
 *
 * Supported providers:
 * - "youtube"   -> source: YouTube URL or video ID (recommended: Unlisted or Public YouTube video)
 * - "s3"        -> source: Direct MP4/WebM URL (e.g. https://getrepeat.s3.ap-south-1.amazonaws.com/...)
 * - "instagram" -> source: Instagram Reel/Post URL (opens cleanly via external fallback if blocked in WebView)
 */
export const TUTORIAL_VIDEOS = [
  {
    id: "salary-advances",
    title: "Salary Advance Chahiye?",
    description:
      "Apply for a salary advance in seconds right from HrBook.",
    duration: "0:31",
    category: "Leaves & Advances",
    audience: "all",
    format: "reel",
    provider: "youtube",
    source: "https://youtube.com/shorts/udx3kkxpyfs?si=vnzJywDvasMI9o4P",
    thumbnail: "",
  },
];

export function extractYouTubeId(input) {
  const raw = String(input || "").trim();
  if (!raw) return "";
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
  try {
    const url = new URL(raw);
    if (url.hostname.includes("youtu.be")) {
      return url.pathname.replace(/^\//, "").split("/")[0];
    }
    if (url.searchParams.get("v")) {
      return url.searchParams.get("v");
    }
    const match = url.pathname.match(/\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  } catch {
    return "";
  }
  return "";
}

export function resolveTutorialMedia(tutorial) {
  const provider = tutorial?.provider || "youtube";
  const source = String(tutorial?.source || "").trim();

  if (provider === "youtube") {
    const ytId = extractYouTubeId(source);
    const isReel =
      tutorial?.format === "reel" || source.toLowerCase().includes("/shorts/");
    return {
      provider: "youtube",
      isReel,
      hasMedia: Boolean(ytId),
      embedUrl: ytId
        ? `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`
        : "",
      externalUrl: ytId ? `https://www.youtube.com/watch?v=${ytId}` : "",
      thumbnailUrl:
        tutorial?.thumbnail ||
        (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : ""),
    };
  }

  if (provider === "s3") {
    return {
      provider: "s3",
      isReel: tutorial?.format === "reel",
      hasMedia: Boolean(source),
      videoUrl: source,
      externalUrl: source,
      thumbnailUrl: tutorial?.thumbnail || "",
    };
  }

  return {
    provider: "instagram",
    isReel: true,
    hasMedia: Boolean(source),
    externalUrl: source,
    thumbnailUrl: tutorial?.thumbnail || "",
  };
}
