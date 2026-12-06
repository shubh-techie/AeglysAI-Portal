import { scheduleCopy } from "./hackathons";
import { recordingSchema, youtubeUrl } from "./speakingShowcase";
import type { Category } from "./eventShowcase";
import type { SpeakingShowcase } from "./speakingShowcase";

interface ApprovedContent {
  publicationApproved: boolean;
}

export interface EventPhoto extends ApprovedContent {
  filename: string;
  caption: string;
  alt: string;
  credit: string;
  order: number;
}
interface EventResult extends ApprovedContent {
  placement: string;
  team: string;
  project: string;
  challenge: string;
  summary: string;
  projectUrl: string;
  photo?: EventPhoto;
}

interface EventCoverage extends ApprovedContent {
  title: string;
  publisher: string;
  publishedOn: string;
  url: string;
  description: string;
  image?: EventPhoto;
}

interface VerifiedEventRole {
  recordId: string;
  role: Extract<Category, "Judge" | "Organizer" | "Mentor" | "Partner" | "Speaker" | "Keynote Speaker">;
}

const grandFinaleId = "MSEtaGedtxU";
const recordings: SpeakingShowcase["recordings"] = [
  recordingSchema.parse({
    id: grandFinaleId,
    title: "AEGYTHON 2026 Grand Finale",
    channel: "AeglysAI",
    context: "Grand Finale · November 28, 2026",
    metadataVerification: "VERIFIED",
    metadataSource: youtubeUrl(grandFinaleId),
    metadataVerifiedAt: "2026-12-05",
    publicationApproved: true,
  }),
];
const results: EventResult[] = [];
const photos: EventPhoto[] = [];
const articles: EventCoverage[] = [];
const linkedinHighlights: EventCoverage[] = [];
// Add a public registry record ID only when the owner has verified the actual event role.
// Invited/unconfirmed people do not belong in this list. Keep evidence in the owner review.
const verifiedEventRoles: VerifiedEventRole[] = [];

export const aegython2026 = {
  completion: {
    status: "AEGYTHON 2026 — Completed",
    headline: "Celebrating the builders behind AEGYTHON 2026.",
    description: `AEGYTHON 2026 concluded with its Grand Finale on ${scheduleCopy.finale}. Explore the projects, presentations and community highlights from the event.`,
  },
  grandFinaleUrl: youtubeUrl(grandFinaleId),
  recordings: [...new Map(recordings.map(recording => [recording.id, recordingSchema.parse(recording)])).values()],
  articles: articles.filter(item => item.publicationApproved),
  linkedinHighlights: linkedinHighlights.filter(item => item.publicationApproved),
  verifiedEventRoles,
  results: results.filter(item => item.publicationApproved),
  photos: photos.filter(item => item.publicationApproved).toSorted((a, b) => a.order - b.order),
};

const photoDirectory = "hackathons/aegython-2026";

export function eventPhotoAsset(filename: string) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*\.(?:webp|png|jpe?g|avif)$/.test(filename)) {
    throw new Error("Invalid AEGYTHON photo filename");
  }
  return `${photoDirectory}/${filename}`;
}

export function approvedExternalUrl(input: string) {
  const url = new URL(input);
  if (url.protocol !== "https:" || url.username || url.password
      || !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(url.hostname)
      || /^(?:\d{1,3}\.){3}\d{1,3}$|\.(?:localhost|local|internal)$/i.test(url.hostname)
      || /^(?:docs|drive|sheets)\.google\.com$/i.test(url.hostname)
      || /token|secret|credential|auth|signature/i.test(url.search)) {
    throw new Error("Expected a reviewed public HTTPS URL");
  }
  return url.href;
}
