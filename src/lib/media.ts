import { mediaConfig } from "@/lib/data";

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
const MEDIA_BASE = (process.env.NEXT_PUBLIC_MEDIA_BASE_URL || mediaConfig.baseUrl || "").replace(/\/$/, "");

export type MediaResolution =
  | {
      verified: true;
      src: string;
      videoSrc?: string;
      alt: string;
      credit: string;
      creditUrl?: string;
      verifiedAt: string;
      sourceUrl?: string;
    }
  | {
      verified: false;
      label: string;
      hint: string;
      steps: string[];
      policy: string;
    };

function absolute(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const clean = path.replace(/^\//, "");
  if (MEDIA_BASE) return `${MEDIA_BASE}/${clean}`;
  return `${BASE_PATH}/${clean}`;
}

/**
 * One place that decides whether a sign has a verified Egyptian Sign Language image.
 * Add an entry to `verified` in data/media-config.json (plus the file it points to) and
 * every lesson, dictionary card and practice prompt picks it up with no code change.
 */
export function resolveMedia(id: string): MediaResolution {
  const entry = mediaConfig.verified[id];
  if (!entry || !entry.image) {
    return {
      verified: false,
      label: mediaConfig.placeholderLabel,
      hint: mediaConfig.placeholderHint,
      steps: mediaConfig.verificationSteps,
      policy: mediaConfig.policy,
    };
  }
  const videoIds = (mediaConfig.video?.ids || []) as string[];
  const videoPath = (mediaConfig.video?.enabled && videoIds.includes(id) && (entry as { video?: boolean }).video !== false)
    ? String(mediaConfig.video.path || "").replace("{id}", id)
    : "";
  return {
    verified: true,
    src: absolute(entry.image),
    videoSrc: videoPath ? absolute(videoPath) : undefined,
    alt: entry.alt || `صورة إشارة ${id}`,
    credit: entry.credit || entry.verifiedBy,
    creditUrl: entry.creditUrl,
    verifiedAt: entry.verifiedAt,
    sourceUrl: entry.sourceUrl,
  };
}

export function verifiedCount(): number {
  return Object.keys(mediaConfig.verified).length;
}

export function mediaPolicy(): string {
  return mediaConfig.policy;
}
