import { artwork, fullArtwork } from "./reference-artwork.js";
const directory = "/media/planner";
const pages = {
  Standard: [
    ["daily", "Daily", "Daily planning sample"],
    ["weekly", "Weekly", "Weekly planning sample"],
    ["monthly", "Monthly", "Monthly overview sample"],
  ],
  Premium: [
    ["excuse-breaker", "Excuses", "Excuse Breaker sample"],
    ["focus", "Focus", "Focus System sample"],
    ["reset", "Reset", "Reset System sample"],
  ],
};
export function productMedia(tier = "Standard") {
  const edition = tier === "Premium" ? "Premium" : "Standard";
  const slug = edition.toLowerCase();
  return [
    {
      id: "cover",
      type: "image",
      label: "Cover",
      title: "Product cover",
      ...artwork("hard-thing-first-book", "(max-width: 780px) 85vw, 45vw"),
      zoomSrc: fullArtwork("hard-thing-first-book"),
      thumbnail: `${directory}/cover-thumb.jpg`,
      alt: "The Hard Thing First product cover",
    },
    ...pages[edition].map(([id, label, title]) => ({
      id,
      type: "image",
      label,
      title,
      src: `${directory}/${slug}-${id}.png`,
      thumbnail: `${directory}/${slug}-${id}-thumb.jpg`,
      alt: `${title} from the current sample PDF`,
    })),
    {
      id: "video",
      type: "video",
      label: "Video",
      title: "Sample video preview",
      src: `${directory}/${slug}-sample-preview.mp4`,
      poster: `${directory}/${slug}-video-poster.jpg`,
      thumbnail: `${directory}/${slug}-video-thumb.jpg`,
      duration: "0:16",
      alt: "A silent 16-second preview of the sample PDF pages",
    },
  ];
}
