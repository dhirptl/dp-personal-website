"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./HeroVideo.module.css";

/* Silent looping clip layered over a project's hero still. The still stays in
   the page underneath (it is the lcp image and carries the alt text), and the
   video only fades in once it is actually playing. So reduced motion, blocked
   autoplay, a failed download or no js all just show the still. Playback is
   started here instead of with the autoplay attribute, so with preload="none"
   nothing is fetched until the hero is on screen and motion is allowed. */
export function HeroVideo({ src }: { src: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    // react leaves muted out of the server html, and unmuted autoplay is blocked
    v.muted = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let onScreen = false;

    const sync = () => {
      if (onScreen && !reduced.matches) {
        // rejects when autoplay is blocked or a pause interrupts it: keep the still
        v.play().catch(() => {});
        return;
      }
      v.pause();
      if (reduced.matches) setPlaying(false);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        sync();
      },
      { threshold: 0.2 },
    );
    io.observe(v);
    reduced.addEventListener("change", sync);
    return () => {
      io.disconnect();
      reduced.removeEventListener("change", sync);
      v.pause();
    };
  }, []);

  return (
    <video
      ref={ref}
      className={`${styles.video} ${playing ? styles.playing : ""}`}
      src={src}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      aria-hidden="true"
      tabIndex={-1}
      onPlaying={() => setPlaying(true)}
    />
  );
}
