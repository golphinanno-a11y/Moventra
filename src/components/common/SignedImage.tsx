"use client";

import Image, { ImageLoaderProps, ImageProps } from "next/image";

function signedImageLoader({ src, width, quality }: ImageLoaderProps): string {
  if (src.startsWith("/api/images/signed")) {
    const separator = src.includes("?") ? "&" : "?";
    return `${src}${separator}w=${width}&q=${quality || 80}`;
  }
  return src;
}

export function SignedImage({ src, ...props }: ImageProps) {
  const isSignedProxy = typeof src === "string" && src.startsWith("/api/images/signed");
  return (
    <Image
      {...props}
      src={src}
      loader={isSignedProxy ? signedImageLoader : undefined}
    />
  );
}
