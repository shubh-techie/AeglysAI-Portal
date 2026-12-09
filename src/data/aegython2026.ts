import { mediaArticles, publicMediaThumbnail, sortedMediaArticles } from "./media";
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
  credit?: string;
  order: number;
}
interface GalleryPhoto extends EventPhoto {
  id: string;
  category: "Grand Finale" | "Project Presentations" | "Judges and Organizers" | "Community Moments" | "Expert Q&A Promotional Artwork";
}
interface EventResult extends ApprovedContent {
  id: string;
  placement: 1 | 2 | 3;
  team: string;
  project: string;
  representative?: string;
  challenge?: string;
  projectUrl?: string;
  // Set only after confirming the destination and approval to publish it.
  linkedinUrl?: string;
  photo?: EventPhoto;
}

interface EventCoverage extends ApprovedContent {
  id: string;
  title: string;
  publisher: string;
  publishedOn: string;
  language: string;
  description: string;
  image?: EventPhoto;
  thumbnail?: { path: string; alt: string } | null;
  reproductionApproved: boolean;
  order: number;
  mediaType: "online" | "print";
  url?: string;
  sourcePage?: number;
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
const results: EventResult[] = [
  {
    id: "team-fiducia",
    placement: 1,
    team: "Team Fiducia",
    project: "Fiduciary WealthTech",
    representative: "Achyut Pandey",
    publicationApproved: true,
  },
  {
    id: "krypto-etox",
    placement: 2,
    team: "Krypto Etox",
    project: "LensQL AI — Autonomous Surveillance Intelligence & Natural-Language Video Query Engine",
    representative: "Prince Kumar Prajapati",
    publicationApproved: true,
  },
  {
    id: "coding-ninjas",
    placement: 3,
    team: "Coding Ninjas",
    project: "EduNova",
    publicationApproved: true,
  },
];
const photos: GalleryPhoto[] = [
  {
    id: "grand-finale-1", filename: "grand-finale-1-public.webp",
    category: "Grand Finale", order: 1, publicationApproved: true,
    caption: "Grand Finale highlights", alt: "Group portraits, a trophy presentation and an attendee at a laptop. Private meeting panel obscured.",
  },
  {
    id: "grand-finale-2", filename: "grand-finale-2-public.webp",
    category: "Community Moments", order: 2, publicationApproved: true,
    caption: "Community moments from the Grand Finale", alt: "A group in AEGYTHON hoodies and a trophy presentation. Private meeting panel obscured.",
  },
  {
    id: "grand-finale-3", filename: "grand-finale-3-public.webp",
    category: "Grand Finale", order: 3, publicationApproved: true,
    caption: "Grand Finale photo mosaic", alt: "A group in event hoodies surrounded by venue and trophy photos. Private meeting panel obscured.",
  },
  {
    id: "grand-finale-4", filename: "grand-finale-4-public.webp",
    category: "Grand Finale", order: 4, publicationApproved: true,
    caption: "Scenes from the Grand Finale", alt: "Two rows of group, venue and trophy photos framing the event title. Private meeting panel obscured.",
  },
  {
    id: "grand-finale-5", filename: "grand-finale-5-public.webp",
    category: "Grand Finale", order: 5, publicationApproved: true,
    caption: "Portraits and highlights from the Grand Finale", alt: "An individual portrait, a group in event hoodies and trophy presentations. Private meeting panel obscured.",
  },
];
const eventPressIds = ["news-monitor-grand-finale", "purvanchal-surya-grand-finale"];
const articles: EventCoverage[] = [
  ...sortedMediaArticles(mediaArticles.filter(item => eventPressIds.includes(item.id))).map((item, index) => ({
    id: item.id, title: item.title, publisher: item.publication, publishedOn: item.publishedDate!,
    language: item.language!, description: item.summary, mediaType: item.mediaType!, url: item.url,
    sourcePage: item.sourcePage, thumbnail: publicMediaThumbnail(item), reproductionApproved: item.reproductionApproved === true,
    order: index + 1, publicationApproved: true,
  })),
];
const linkedinHighlights: EventCoverage[] = [];
// Add a public registry record ID only when the owner has verified the actual event role.
// Invited/unconfirmed people do not belong in this list. Keep evidence in the owner review.
const verifiedEventRoles: VerifiedEventRole[] = [];

const approvedPhotos = photos.filter(item => item.publicationApproved)
  .toSorted((a, b) => a.order - b.order);
const photoIds = new Set<string>();
for (const photo of approvedPhotos) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(photo.id) || photoIds.has(photo.id)
      || !photo.alt.trim() || !photo.caption.trim() || !Number.isSafeInteger(photo.order) || photo.order < 1) {
    throw new Error("Invalid approved AEGYTHON gallery record");
  }
  photoIds.add(photo.id);
}

const coverageIds = new Set<string>();
const coverageUrls = new Set<string>();
for (const item of [...articles, ...linkedinHighlights].filter(item => item.publicationApproved)) {
  const url = item.url ? approvedExternalUrl(item.url) : undefined;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id) || coverageIds.has(item.id)
      || (url && coverageUrls.has(url)) || !Number.isSafeInteger(item.order) || item.order < 1
      || (item.mediaType === "online" && !url)
      || (item.mediaType === "print" && (!item.sourcePage || !Number.isSafeInteger(item.sourcePage) || item.sourcePage < 1))) {
    throw new Error("Invalid or duplicate AEGYTHON coverage record");
  }
  coverageIds.add(item.id);
  if (url) coverageUrls.add(url);
}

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
  results: results.filter(item => item.publicationApproved).toSorted((a, b) => a.placement - b.placement),
  photos: approvedPhotos,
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
