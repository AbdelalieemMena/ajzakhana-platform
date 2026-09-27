import React, { type ImgHTMLAttributes } from "react";

// Serves the .webp sibling of a /images/*.jpg|png file and keeps the original
// as the <img> fallback. Every image in client/public/images has a WebP copy
// generated next to it; a file without one simply falls through to the <img>.
// The <picture> element is not positioned, so an absolutely positioned <img>
// still lays out against the same ancestor it did before.

export function webpSibling(src: string) {
  return /\.(png|jpe?g)$/i.test(src) ? src.replace(/\.(png|jpe?g)$/i, ".webp") : null;
}

export function Picture({ src, alt, ...img }: ImgHTMLAttributes<HTMLImageElement> & { src: string; alt: string }) {
  const webp = webpSibling(src);
  return (
    <picture>
      {webp ? <source srcSet={webp} type="image/webp" /> : null}
      <img src={src} alt={alt} decoding="async" {...img} />
    </picture>
  );
}
