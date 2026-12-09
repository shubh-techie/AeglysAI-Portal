declare module "virtual:aegython-approved-media" {
  const images: Record<string, () => Promise<{ default: import("astro").ImageMetadata }>>;
  export default images;
}
