"use client";

import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react";
import {
  LIQUID_METAL_CHROME,
  LIQUID_METAL_OPACITY,
} from "@/components/ui/liquid-metal-chrome";
import { canRunHeavyEffects, whenPageIdle } from "@/lib/device-capability";
import styles from "./ChromeRim.module.css";

type MetalProps = Record<string, unknown> & { style?: CSSProperties };

/*
 * Only a ~7px bezel of the shader ever shows, so it doesn't need to render at
 * retina density. paper-design defaults minPixelRatio to 2 (1x screens render
 * at 2x) and caps at 1920*1080*4 pixels; on the hero that meant ~2.5M pixels
 * shaded every frame. Render at device density (1x floor) and cap the canvas
 * at ~1MP: about one shader pixel per CSS pixel on a 1280x800 host, scaled
 * down smoothly beyond that, which a soft chrome sweep in a thin band hides.
 */
const MIN_PIXEL_RATIO = 1;
const MAX_PIXEL_COUNT = 1280 * 800;

/**
 * Liquid-metal chrome that fills the host. Pair with a double-bezel shell
 * (padding + raised inner plate) so only the bezel gap shows as chrome.
 * Same plate params + opacity as button liquid-metal fills.
 * The shader only loads after the page is loaded + idle, and never on phones /
 * low-end devices, which keep a static chrome gradient instead.
 * Once mounted the shader stays mounted (a remount means a new WebGL context
 * and shader compile, which janks); off-screen it is paused with speed 0,
 * which stops paper-design's rAF loop entirely.
 * `animated={false}` renders only the static chrome gradient (no observers,
 * no shader) — used where many rims would be on screen at once, e.g. cards.
 */
export function ChromeRim({ animated = true }: { animated?: boolean } = {}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [visible, setVisible] = useState(false);
  // capable device + page loaded and idle; checked in an effect (never during
  // render) so the server HTML and hydration match
  const [ready, setReady] = useState(false);
  const [Metal, setMetal] = useState<ComponentType<MetalProps> | null>(null);
  const [params, setParams] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!animated || !canRunHeavyEffects()) return;
    return whenPageIdle(() => setReady(true));
  }, [animated]);

  useEffect(() => {
    const el = hostRef.current;
    if (!animated || !el) return;
    const io = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "80px", threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [animated]);

  useEffect(() => {
    // lazy first mount only: once Metal is loaded it stays loaded
    if (Metal || !visible || !ready || reducedMotion) return;
    let active = true;
    import("@/components/ui/liquid-metal").then((m) => {
      if (!active) return;
      const base = m.liquidMetalPresets[0].params as Record<string, unknown>;
      setParams({ ...base, ...LIQUID_METAL_CHROME });
      setMetal(() => m.default as ComponentType<MetalProps>);
    });
    return () => {
      active = false;
    };
  }, [Metal, visible, ready, reducedMotion]);

  if (reducedMotion) return null;

  // stays true after first mount; visibility only pauses/resumes the shader
  const live = Metal && params;

  return (
    <div
      ref={hostRef}
      className={[styles.rim, live && styles.live].filter(Boolean).join(" ")}
      aria-hidden="true"
    >
      {live ? (
        <Metal
          {...params}
          speed={visible ? params.speed : 0}
          minPixelRatio={MIN_PIXEL_RATIO}
          maxPixelCount={MAX_PIXEL_COUNT}
          style={{
            width: "100%",
            height: "100%",
            borderRadius: "inherit",
            opacity: LIQUID_METAL_OPACITY,
          }}
        />
      ) : null}
    </div>
  );
}
