import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./ScrollScrubVideo.css";

gsap.registerPlugin(ScrollTrigger);

type Props = {
  src: string;
  poster: string;
  label: string;
  scrollTrigger: React.RefObject<HTMLElement | null>;
};

export default function ScrollScrubVideo({ src, poster, label, scrollTrigger }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    const trigger = scrollTrigger.current;
    if (!video || !trigger) return;

    let tween: gsap.core.Tween | undefined;
    let disposed = false;

    const setupScrollScrub = () => {
      if (disposed || !Number.isFinite(video.duration) || video.duration <= 0) return;
      tween?.scrollTrigger?.kill();
      tween?.kill();
      video.pause();
      video.currentTime = 0;
      tween = gsap.to(video, {
        currentTime: video.duration,
        ease: "none",
        scrollTrigger: {
          trigger,
          start: "top top",
          end: "bottom top",
          scrub: true,
          invalidateOnRefresh: true,
        },
      });
      setReady(true);
      ScrollTrigger.refresh();
    };

    const onError = () => setFailed(true);
    video.addEventListener("loadedmetadata", setupScrollScrub);
    video.addEventListener("error", onError);
    if (video.readyState >= 1) setupScrollScrub();

    return () => {
      disposed = true;
      video.removeEventListener("loadedmetadata", setupScrollScrub);
      video.removeEventListener("error", onError);
      tween?.scrollTrigger?.kill();
      tween?.kill();
      video.pause();
    };
  }, [src, scrollTrigger]);

  return (
    <div className="scroll-scrub-video" role="group" aria-label={label}>
      <div className="scroll-scrub-video__glow" aria-hidden="true" />
      <video
        ref={videoRef}
        className={`scroll-scrub-video__media${ready && !failed ? " is-ready" : ""}`}
        src={src}
        poster={poster}
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        aria-label={label}
      />
      {failed && <img className="scroll-scrub-video__fallback" src={poster} alt={label} />}
      <div className="scroll-scrub-video__shade" aria-hidden="true" />
      <span className="scroll-scrub-video__hint">SCROLL TO PLAY · SCROLL UP TO REWIND</span>
    </div>
  );
}
