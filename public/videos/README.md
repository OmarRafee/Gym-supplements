# Hero video asset

Place the approved MP4 at `public/videos/watermarked_preview.mp4`.

The homepage reads it from `${import.meta.env.BASE_URL}videos/watermarked_preview.mp4` and scrubs `currentTime` with GSAP ScrollTrigger. It does not autoplay: scrolling down advances the clip and scrolling up rewinds it. Keep the file muted/no-audio and preferably encode it as H.264 MP4 with `yuv420p` for broad browser support.

The current supplied preview includes an Envato watermark. Replace it with a properly licensed, unwatermarked export before public commercial use.
