import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Expand,
  FileText,
  ImageOff,
  Play,
  Sprout,
} from "lucide-react";
import { Button, Eyebrow, Modal } from "../lib";
import { productMedia } from "../content/product-media";

export function ProductMediaGallery({
  product,
  onPreview,
  overlayOpen = false,
}) {
  const media = useMemo(() => productMedia(product.tier), [product.tier]);
  const [selected, setSelected] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);
  const video = useRef(null);
  const tabs = useRef([]);
  const hoverTimer = useRef(null);
  const prefix = useId();
  const item = media[selected];
  const panelId = `${prefix}-product-media`;

  const select = (index, focus = false) => {
    clearTimeout(hoverTimer.current);
    const next = (index + media.length) % media.length;
    if (next !== selected) {
      video.current?.pause();
      setSelected(next);
      setStarted(false);
      setError(null);
    }
    if (focus) tabs.current[next]?.focus({ preventScroll: true });
  };
  const hover = (event, index) => {
    if (
      event.pointerType !== "mouse" ||
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    )
      return;
    // Merely passing over a thumbnail must not interrupt a video the user is watching.
    if (video.current && !video.current.paused) return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => select(index), 130);
  };
  const key = (event, index) => {
    const next =
      event.key === "ArrowRight"
        ? index + 1
        : event.key === "ArrowLeft"
          ? index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? media.length - 1
              : null;
    if (next !== null) {
      event.preventDefault();
      select(next, true);
    }
  };
  useEffect(() => {
    const player = video.current;
    return () => player?.pause();
  }, [selected]);
  useEffect(() => {
    if (overlayOpen) video.current?.pause();
  }, [overlayOpen]);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) video.current?.pause();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearTimeout(hoverTimer.current);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  const play = async () => {
    try {
      if (video.current?.ended) video.current.currentTime = 0;
      await video.current?.play();
    } catch {
      setError(item.id);
    }
  };

  return (
    <section
      className="product-gallery product-gallery-commerce"
      aria-label={`${product.name} product gallery`}
      data-quiet-skip
    >
      {/* DOM order follows accessible tabs → panel. CSS places the large view above the thumbnails. */}
      <div
        className="product-media-thumbnails"
        role="tablist"
        aria-label="Product previews"
        aria-orientation="horizontal"
      >
        {media.map((entry, index) => (
          <button
            type="button"
            role="tab"
            id={`${prefix}-media-${entry.id}`}
            key={entry.id}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            className={`product-media-thumb${selected === index ? " selected" : ""}`}
            aria-selected={selected === index}
            aria-controls={panelId}
            aria-label={`Show ${entry.title}`}
            tabIndex={selected === index ? 0 : -1}
            onClick={() => select(index)}
            onKeyDown={(event) => key(event, index)}
            onPointerEnter={(event) => hover(event, index)}
            onPointerLeave={() => clearTimeout(hoverTimer.current)}
          >
            <span className="product-thumb-art">
              <img
                src={entry.thumbnail}
                alt=""
                loading="eager"
                width="180"
                height="222"
              />
              {entry.type === "video" && (
                <span className="product-thumb-play">
                  <Play size={16} fill="currentColor" strokeWidth={1.3} />
                </span>
              )}
            </span>
            <span className="product-thumb-label">
              {entry.label}
              {entry.type === "video" && <small>{entry.duration}</small>}
            </span>
          </button>
        ))}
      </div>

      <div
        className={`product-media-main ${item.type === "video" ? "is-video" : "is-image"}`}
        id={panelId}
        role="tabpanel"
        aria-labelledby={`${prefix}-media-${item.id}`}
        tabIndex={item.type === "image" ? 0 : undefined}
        data-media-id={item.id}
        data-media-type={item.type}
      >
        {error === item.id ? (
          <div className="product-media-error" role="alert">
            <ImageOff size={30} />
            <p>This preview couldn’t load.</p>
            <Button
              secondary
              onClick={() => {
                setError(null);
                setRetry((n) => n + 1);
              }}
            >
              Try again
            </Button>
          </div>
        ) : item.type === "video" ? (
          <>
            <video
              key={`${item.id}-${retry}`}
              ref={video}
              className="product-gallery-video"
              controls
              playsInline
              preload="metadata"
              poster={item.poster}
              aria-label={item.alt}
              onPlay={() => setStarted(true)}
              onEnded={() => setStarted(false)}
              onError={() => setError(item.id)}
            >
              <source src={item.src} type="video/mp4" />
              Your browser cannot play this video.{" "}
              <a href={item.zoomSrc || item.src}>Open the sample video</a>.
            </video>
            <img
              className="product-video-print-poster"
              src={item.poster}
              alt={item.alt}
            />
            {!started && (
              <button
                className="product-video-start"
                type="button"
                onClick={play}
                aria-label="Play sample video preview"
              >
                <span>
                  <Play size={27} fill="currentColor" strokeWidth={1.4} />
                </span>
                <strong>Play sample preview</strong>
                <small>16 seconds · No audio</small>
              </button>
            )}
          </>
        ) : (
          <img
            key={`${item.id}-${retry}`}
            className={`product-main-image ${item.id === "cover" ? "is-cover" : "is-page"}`}
            src={item.src}
            srcSet={item.srcSet}
            sizes={item.sizes}
            alt={item.alt}
            onError={() => setError(item.id)}
          />
        )}
        {item.type === "image" && error !== item.id && (
          <button
            className="product-media-enlarge"
            type="button"
            onClick={() => setZoom(true)}
            aria-label={`Enlarge ${item.title}`}
            title="View larger image"
          >
            <Expand size={18} />
          </button>
        )}
        <div className="product-media-label" aria-hidden="true">
          <span>
            {item.type === "video"
              ? "SILENT SAMPLE PREVIEW"
              : item.id === "cover"
                ? "PRODUCT PREVIEW"
                : "SAMPLE PDF PAGE"}
          </span>
          <span>{String(selected + 1).padStart(2, "0")} / 05</span>
        </div>
        <div className="product-media-navigation">
          <button
            type="button"
            aria-label="Previous product preview"
            onClick={() => select(selected - 1)}
          >
            <ChevronLeft size={22} />
          </button>
          <button
            type="button"
            aria-label="Next product preview"
            onClick={() => select(selected + 1)}
          >
            <ChevronRight size={22} />
          </button>
        </div>
        <span className="product-media-status" aria-live="polite">
          {item.title}, {selected + 1} of {media.length}
        </span>
      </div>

      <div className="product-gallery-footer">
        <button
          className="product-preview-button"
          type="button"
          onClick={onPreview}
        >
          <BookOpen size={17} />
          Take a look inside <ArrowUpRight size={16} />
        </button>
        <div className="product-format">
          <span>
            <FileText size={14} />
            A4, print-ready PDF
          </span>
          <span>
            <Sprout size={14} />
            Undated & reusable
          </span>
        </div>
        <p className="product-gallery-disclosure">
          Page images and video show the current sample PDFs.
        </p>
      </div>
      {zoom && item.type === "image" && (
        <Modal
          wide
          title={item.title}
          className="product-image-modal"
          onClose={() => setZoom(false)}
        >
          <Eyebrow>PRODUCT / SAMPLE PREVIEW</Eyebrow>
          <h2>{item.title}</h2>
          <div className="product-image-zoom">
            <img src={item.zoomSrc || item.src} alt={item.alt} />
          </div>
          <a
            className="text-link"
            href={item.zoomSrc || item.src}
            target="_blank"
            rel="noreferrer"
          >
            Open full-size image <ArrowUpRight size={15} />
          </a>
        </Modal>
      )}
    </section>
  );
}
