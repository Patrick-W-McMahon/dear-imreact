import {useEffect, useId, useRef, useState, type KeyboardEvent} from "react";

type MediaGalleryItemBase = {
  /** Unique, stable key. The host owns URL resolution and access. */
  id: string;
  src: string;
  /** Short, distinct label used by the thumbnail and preview caption. */
  label: string;
  thumbnailSrc?: string;
};

export type MediaGalleryImage = MediaGalleryItemBase & { kind?: "image"; alt: string };
export type MediaGalleryVideo = MediaGalleryItemBase & { kind: "video"; poster?: string };
export type MediaGalleryItem = MediaGalleryImage | MediaGalleryVideo;

export type MediaGalleryProps = {
  items: readonly MediaGalleryItem[];
  selectedId: string | null;
  onSelectionChange: (id: string) => void;
  /** Delegate opening a successfully loaded image to the host (for example, a lightbox). */
  onImageActivate?: (item: MediaGalleryImage) => void;
  label?: string;
  emptyText?: string;
  /** Flush preview and strip, with an accessible but visually hidden caption. */
  presentation?: "standard" | "storefront";
  className?: string;
};

function GalleryVideo({item}: {item: MediaGalleryVideo}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    return () => { video?.pause(); };
  }, [item.src]);
  return <video ref={ref} src={item.src} poster={item.poster?.trim() || undefined}
    aria-label={item.label} controls preload="metadata" playsInline/>;
}
function GalleryImage({item, onActivate}: {item: MediaGalleryImage; onActivate?: (item: MediaGalleryImage) => void}) {
  const [state, setState] = useState<"loading" | "loaded" | "error">("loading");
  if (state === "error") return <p className="di-media-empty" role="status">Image unavailable.</p>;
  const image = <img src={item.src} alt={item.alt} draggable={false}
    onLoad={() => setState("loaded")} onError={() => setState("error")}/>;
  return onActivate ? <button type="button" className="di-media-open-image" aria-label={"Open image: " + item.label}
    aria-disabled={state !== "loaded"} onClick={() => { if (state === "loaded") onActivate(item); }}>{image}</button> : image;
}
/** Controlled image and video preview with a keyboard-navigable thumbnail strip. */
export function MediaGallery({items, selectedId, onSelectionChange, onImageActivate, label = "Media gallery", emptyText = "No media to display.", presentation = "standard", className}: MediaGalleryProps) {
  const previewId = useId();
  const strip = useRef<HTMLDivElement>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const selected = items.findIndex((item) => item.id === selectedId);
  const activeIndex = selected < 0 ? 0 : selected;
  const active = items[activeIndex];
  const rovingId = items.some((item) => item.id === focusedId) ? focusedId : active?.id;

  function revealThumbnail(index: number) {
    const rail=strip.current, button=rail?.querySelectorAll<HTMLButtonElement>(".di-media-thumbnail")[index];
    if (!rail || !button) return;
    const viewport=rail.getBoundingClientRect(), target=button.getBoundingClientRect();
    const left=viewport.left+rail.clientLeft, right=left+rail.clientWidth;
    // Physical distances work with both LTR and RTL scroll origins. Never scroll the page.
    const delta=target.left<left?target.left-left-4:target.right>right?target.right-right+4:0;
    if(delta)rail.scrollBy({left:delta,behavior:"instant"});
  }
  useEffect(() => {
    if (active) revealThumbnail(activeIndex);
  }, [active?.id, activeIndex]);

  function select(index: number) {
    const item = items[index];
    if (item && item.id !== selectedId) onSelectionChange(item.id);
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const last = items.length - 1;
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = index + (rtl ? 1 : -1); break;
      case "ArrowRight": next = index + (rtl ? -1 : 1); break;
      case "Home": next = 0; break;
      case "End": next = last; break;
      default: return;
    }
    event.preventDefault();
    next = Math.min(last, Math.max(0, next));
    const button = strip.current?.querySelectorAll<HTMLButtonElement>(".di-media-thumbnail")[next];
    button?.focus({preventScroll: true});
    revealThumbnail(next);
  }

  return <section aria-label={label} data-presentation={presentation === "storefront" ? presentation : undefined} className={["di-media-gallery", className].filter(Boolean).join(" ")}>
    {!active ? <p className="di-media-empty">{emptyText}</p> : <>
      <figure className="di-media-preview" id={previewId}>
        <div className="di-media-stage">
          {!active.src.trim() ? <p className="di-media-empty">Media unavailable.</p> : active.kind === "video"
            ? <GalleryVideo key={active.id + ":" + active.src} item={active}/>
            : <GalleryImage key={active.id + ":" + active.src} item={active} onActivate={onImageActivate}/>}
          {items.length > 1 && ([-1, 1] as const).map((step) => {
            const unavailable = !items[activeIndex + step];
            return <button type="button" key={step} className="di-media-edge"
              data-side={step < 0 ? "start" : "end"} aria-controls={previewId}
              aria-label={step < 0 ? "Previous media" : "Next media"} aria-disabled={unavailable}
              onClick={() => { if (!unavailable) select(activeIndex + step); }}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d={step < 0
                ? "m12 4-6 6 6 6" : "m8 4 6 6-6 6"} fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>;
          })}
        </div>
        <figcaption role={presentation === "storefront" ? "status" : undefined} aria-live="polite" aria-atomic="true">{active.label} <span>{activeIndex + 1} / {items.length}</span></figcaption>
      </figure>
      <div className="di-media-strip" role="group" aria-label="Thumbnails: use arrow keys to browse, Enter to select" ref={strip} onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocusedId(null);
      }}>
        {items.map((item, index) => <button type="button" className="di-media-thumbnail" key={item.id}
          aria-controls={previewId} aria-label={item.label} aria-current={index === activeIndex ? "true" : undefined}
          tabIndex={item.id === rovingId ? 0 : -1} onFocus={() => {setFocusedId(item.id);revealThumbnail(index);}}
          onClick={() => select(index)}
          onKeyDown={(event) => navigate(event, index)}>
          {(() => {
            const source = item.thumbnailSrc?.trim() || (item.kind === "video" ? item.poster?.trim() : item.src.trim());
            return source ? <img src={source} alt="" loading="lazy" draggable={false}/> : null;
          })()}
          {item.kind === "video" && <span className="di-media-video-mark" aria-hidden="true">▶</span>}
        </button>)}
      </div>
    </>}
  </section>;
}
