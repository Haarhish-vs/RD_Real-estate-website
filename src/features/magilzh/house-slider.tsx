"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";

import { responsiveImage } from "@/lib/utils/image";

export function HouseSlider({ name, images }: { name: string; images: string[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  function show(next: number) {
    const element = track.current;
    if (!element) return;
    const target = (next + images.length) % images.length;
    element.scrollTo({ left: target * element.clientWidth, behavior: "smooth" });
  }

  return (
    <div className="magilzh-slider">
      <div
        className="magilzh-track"
        onScroll={(event) => {
          const { scrollLeft, clientWidth } = event.currentTarget;
          setIndex(Math.round(scrollLeft / clientWidth));
        }}
        ref={track}
      >
        {images.map((url, position) => (
          <img alt={`${name}, view ${position + 1}`} decoding="async" height={600} key={url} loading="lazy" width={800} {...responsiveImage(url, "(max-width: 760px) 100vw, 420px")} />
        ))}
      </div>
      {images.length > 1 ? (
        <>
          <button aria-label={`Previous image of ${name}`} className="magilzh-arrow magilzh-arrow-previous" onClick={() => show(index - 1)} type="button">
            <ChevronLeft aria-hidden="true" size={18} />
          </button>
          <button aria-label={`Next image of ${name}`} className="magilzh-arrow magilzh-arrow-next" onClick={() => show(index + 1)} type="button">
            <ChevronRight aria-hidden="true" size={18} />
          </button>
          <div className="magilzh-dots">
            {images.map((url, position) => (
              <button
                aria-current={position === index}
                aria-label={`Show image ${position + 1} of ${name}`}
                key={url}
                onClick={() => show(position)}
                type="button"
              />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
