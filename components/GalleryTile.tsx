"use client";

import { useState } from "react";
import type { GalleryItem } from "@/lib/site-data";
import { ImageSlot } from "@/components/ImageSlot";
import { WithLiquidMetal } from "@/components/WithLiquidMetal";
import styles from "./GalleryTile.module.css";

// priority marks the tile's (first) image as the page's lcp image: eager load + preload
export function GalleryTile({ item, priority }: { item: GalleryItem; priority?: boolean }) {
  const photos = item.photos ?? null;
  const [idx, setIdx] = useState(0);
  // highest photo index mounted so far: starts at the current + next photo and
  // grows by one per advance, so hidden photos don't download until they're one
  // step away. seen photos stay mounted, which keeps the crossfade intact on
  // fast clicks and avoids a re-decode flash when the carousel wraps around
  const [lastMounted, setLastMounted] = useState(1);

  if (!photos) {
    return (
      <div className={styles.tile}>
        {!item.noImage && (
          <ImageSlot
            src={item.src}
            alt={item.label}
            placeholder={item.label}
            shape="rect"
            zoom={1.04}
            sizes="(max-width: 760px) 50vw, 33vw"
            priority={priority}
          />
        )}
        <span className={styles.cap}>{item.label}</span>
      </div>
    );
  }

  const next = (el?: HTMLElement | null) => {
    const to = (idx + 1) % photos.length;
    setIdx(to);
    setLastMounted((m) => Math.max(m, to + 1));
    // Drop focus so :focus-within doesn't leave the tile permanently colorized.
    // Pointer only: keyboard users keep focus so they can press again
    el?.blur();
  };
  const cur = photos[idx];
  const captioned = photos.some((p) => p.location);
  const gallerySizes = "(max-width: 760px) 50vw, 33vw";

  return (
    <div
      className={[styles.tile, !captioned ? styles.nocap : ""].filter(Boolean).join(" ")}
      onClick={
        captioned
          ? undefined
          : (e) => next(e.currentTarget instanceof HTMLElement ? e.currentTarget : null)
      }
      role={captioned ? undefined : "button"}
      aria-label={captioned ? undefined : "next photo"}
      tabIndex={captioned ? undefined : 0}
      onKeyDown={
        captioned
          ? undefined
          : (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                next();
              }
            }
      }
    >
      {photos.slice(0, lastMounted + 1).map((p, i) => (
        <div key={p.id} className={styles.photo} style={{ opacity: i === idx ? 1 : 0, zIndex: i === idx ? 1 : 0 }}>
          <ImageSlot
            src={p.src}
            alt={p.alt ?? item.label + (p.location ? ` - ${p.location}` : "")}
            placeholder={item.label + (p.location ? ` - ${p.location}` : "")}
            shape="rect"
            zoom={1.04}
            sizes={gallerySizes}
            priority={priority && i === 0}
          />
        </div>
      ))}
      <span className={styles.cap}>{item.label}</span>
      <div className={styles.dots}>
        {photos.map((p, i) => (
          <span key={p.id} className={i === idx ? styles.on : ""}></span>
        ))}
      </div>
      {captioned && (
        <WithLiquidMetal
          as="button"
          className={`${styles.locpill} eng-btn`}
          onClick={(e) => {
            e.stopPropagation();
            // detail is 0 when enter/space triggered the click
            next(e.detail > 0 ? e.currentTarget : null);
          }}
          aria-label="next photo"
        >
          <span className={styles.locText}>{cur.location}</span>
          <span className={styles.arr}>→</span>
        </WithLiquidMetal>
      )}
    </div>
  );
}
