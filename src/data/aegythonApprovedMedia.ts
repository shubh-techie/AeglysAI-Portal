import { aegython2026, eventPhotoAsset } from "./aegython2026";

const eventMediaModule = "virtual:aegython-approved-media";
const resolvedEventMediaModule = "\0" + eventMediaModule;
export const approvedEventMedia: import("vite").Plugin = {
  name: "aegython-approved-media",
  resolveId(id) {
    if (id === eventMediaModule) return resolvedEventMediaModule;
  },
  load(id) {
    if (id !== resolvedEventMediaModule) return;
    // A glob would emit originals even for modules never called by Astro.
    const paths = [...new Set([
      ...aegython2026.photos,
      ...aegython2026.results.map(item => item.photo),
      ...aegython2026.articles.map(item => item.reproductionApproved ? item.image : undefined),
      ...aegython2026.linkedinHighlights.map(item => item.reproductionApproved ? item.image : undefined),
    ].flatMap(photo => photo?.publicationApproved ? [eventPhotoAsset(photo.filename)] : []))];
    return `export default {${paths.map(path => `${JSON.stringify(path)}: () => import(${JSON.stringify('/src/assets/' + path)})`).join(',')}};`;
  },
};
