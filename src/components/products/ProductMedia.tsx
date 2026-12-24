import { useEffect, useRef } from "react";
import { gsap, useGSAP, MQ } from "../../lib/motion";
import { asset } from "../../lib/asset";
import { videoSources } from "../../data/media";
import type { Photo, Video } from "../../types";

const reduced = () => typeof window !== "undefined" && window.matchMedia(MQ.reduced).matches;

/**
 * A Blender video (turntable film or photo clip). It plays muted and looped only while `active` and on
 * screen, and downloads nothing until then. With reduced motion it shows the poster and offers controls.
 */
export function LoopVideo({ video, label, active = true, className = "" }: { video: Video; label: string; active?: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const src = videoSources(video);

  useEffect(() => {
    const el = ref.current!;
    if (reduced()) return;
    let seen = false;
    const sync = () => {
      if (active && seen) {
        if (el.preload !== "auto") el.preload = "auto";
        el.play().catch(() => {});
      } else el.pause();
    };
    const io = new IntersectionObserver(([e]) => ((seen = e.isIntersecting), sync()), { threshold: 0.2 });
    io.observe(el);
    sync();
    return () => io.disconnect();
  }, [active]);

  return (
    <video
      ref={ref}
      className={`h-full w-full object-cover ${className}`}
      poster={src.poster}
      width={video.width}
      height={video.height}
      muted
      loop
      playsInline
      preload="none"
      controls={reduced()}
      aria-label={label}
      disablePictureInPicture
    >
      <source src={src.webm} type="video/webm" />
      <source src={src.mp4} type="video/mp4" />
    </video>
  );
}

/**
 * A product photo that moves slowly toward its focal point while it is the active view
 * (push-in, drift across, or reveal outward). Transform only; reduced motion keeps it still.
 */
export function MotionPhoto({ photo, active = true, sizes, eager = false }: { photo: Photo; active?: boolean; sizes: string; eager?: boolean }) {
  const ref = useRef<HTMLImageElement>(null);
  const { x = 0.5, y = 0.5 } = photo.focal ?? {};
  const motion = photo.motion ?? "push-in";

  useGSAP(
    () => {
      const el = ref.current!;
      gsap.set(el, { transformOrigin: `${x * 100}% ${y * 100}%` });
      if (!active || motion === "still" || reduced()) return void gsap.set(el, { scale: 1, xPercent: 0 });
      const from = motion === "reveal" ? { scale: 1.14 } : motion === "drift" ? { scale: 1.08, xPercent: x < 0.5 ? 2 : -2 } : { scale: 1 };
      const to = motion === "reveal" ? { scale: 1.02 } : motion === "drift" ? { scale: 1.08, xPercent: x < 0.5 ? -2 : 2 } : { scale: 1.07 };
      const tl = gsap.fromTo(el, from, { ...to, duration: 9, ease: "sine.inOut", yoyo: true, repeat: -1 });
      return () => tl.kill();
    },
    { dependencies: [active, motion, x, y] },
  );

  return (
    <img
      ref={ref}
      src={asset(photo.src)}
      srcSet={photo.srcSet?.split(", ").map((s) => asset(s)).join(", ")}
      sizes={sizes}
      alt={photo.alt}
      width={photo.width ?? 1600}
      height={photo.height ?? 1200}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className="h-full w-full object-cover will-change-transform"
      style={{ objectPosition: `${x * 100}% ${y * 100}%` }}
    />
  );
}
