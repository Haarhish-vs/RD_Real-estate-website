const UPLOAD_SEGMENT = "/image/upload/";
const WIDTHS = [480, 800, 1200];

function resized(url: string, width: number) {
  return url.replace(UPLOAD_SEGMENT, `${UPLOAD_SEGMENT}f_auto,q_auto,c_limit,w_${width}/`);
}

/**
 * Image attributes that let Cloudinary send a compressed copy sized for the screen.
 * Other URLs are returned unchanged.
 */
export function responsiveImage(url: string, sizes: string) {
  if (!url.startsWith("https://res.cloudinary.com/") || !url.includes(UPLOAD_SEGMENT)) {
    return { src: url };
  }
  return {
    src: resized(url, 800),
    srcSet: WIDTHS.map((width) => `${resized(url, width)} ${width}w`).join(", "),
    sizes,
  };
}
