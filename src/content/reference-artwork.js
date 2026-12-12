const assets = {
  "vault-logo": {
    src: "/images/reference-hd/vault-logo-720.webp",
    srcSet:
      "/images/reference-hd/vault-logo-360.webp 360w, /images/reference-hd/vault-logo-720.webp 720w, /images/reference-hd/vault-logo-1440.webp 1440w",
    full: "/images/reference-hd/vault-logo-1440.webp",
  },
  "mountain-hero": {
    src: "/images/reference-hd/mountain-hero-1280.webp",
    srcSet:
      "/images/reference-hd/mountain-hero-1280.webp 1280w, /images/reference-hd/mountain-hero-2560.webp 2560w, /images/reference-hd/mountain-hero-3840.webp 3840w",
    full: "/images/reference-hd/mountain-hero-3840.webp",
  },
  "sunset-sky": {
    src: "/images/reference-hd/sunset-sky-1280.webp",
    srcSet:
      "/images/reference-hd/sunset-sky-1280.webp 1280w, /images/reference-hd/sunset-sky-2560.webp 2560w, /images/reference-hd/sunset-sky-3840.webp 3840w",
    full: "/images/reference-hd/sunset-sky-3840.webp",
  },
  "featured-planner-scene": {
    src: "/images/reference-hd/featured-planner-scene-1280.webp",
    srcSet:
      "/images/reference-hd/featured-planner-scene-1280.webp 1280w, /images/reference-hd/featured-planner-scene-2560.webp 2560w, /images/reference-hd/featured-planner-scene-3840.webp 3840w",
    full: "/images/reference-hd/featured-planner-scene-3840.webp",
  },
  "reflection-mountains": {
    src: "/images/reference-hd/reflection-mountains-1280.webp",
    srcSet:
      "/images/reference-hd/reflection-mountains-1280.webp 1280w, /images/reference-hd/reflection-mountains-2560.webp 2560w, /images/reference-hd/reflection-mountains-3840.webp 3840w",
    full: "/images/reference-hd/reflection-mountains-3840.webp",
  },
  "hard-thing-first-book": {
    src: "/images/reference-hd/hard-thing-first-book-1280.webp",
    srcSet:
      "/images/reference-hd/hard-thing-first-book-640.webp 640w, /images/reference-hd/hard-thing-first-book-1280.webp 1280w, /images/reference-hd/hard-thing-first-book-2560.webp 2560w, /images/reference-hd/hard-thing-first-book-2954.webp 2954w",
    full: "/images/reference-hd/hard-thing-first-book-2954.webp",
  },
};
export function artwork(name, sizes = "100vw") {
  const asset = assets[name];
  return { src: asset.src, srcSet: asset.srcSet, sizes };
}
export function fullArtwork(name) {
  return assets[name].full;
}
