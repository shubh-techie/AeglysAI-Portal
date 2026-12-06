import { scheduleCopy } from "./hackathons";
/** Approved public social assets only; null means text-only previews.
 * Image path is relative to public/. Add a real asset before configuring it.
 */
export interface SocialImage { path: string; alt: string; width: number; height: number; }
import { socialPreview } from "./social";
export const hackathonSocialPreview: { image: SocialImage | null } = { image: socialPreview };
export const hackathonSeo = {
  program: { title: "AEGYTHON 2026", description: `AEGYTHON 2026: one free hackathon with six challenge choices, mandatory individual qualification and teams of one to four. Registration and qualification intake are closed; project submission is open. ${scheduleCopy.submissionDeadline} ${scheduleCopy.summary}` },
  events: { title: "AEGYTHON 2026 — Challenges and Rules", description: `AEGYTHON 2026 has concluded. Historical challenge, qualification, team, submission and judging rules. ${scheduleCopy.summary}` },
  community: { title: "AEGYTHON 2026 — People & Partners", description: "AEGYTHON 2026 has concluded. Historical participation information and publication criteria for profiles, roles and affiliations." },
};
