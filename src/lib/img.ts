/** Serve a generated illustration from /public/img.
 * The illustrations ship as .svg files wrapping a compressed WebP image:
 * the GitHub push route Muse uses only carries text files, so the original
 * multi-megabyte .png files could not be uploaded and 404'd on the live
 * site. The .svg versions are text, push cleanly, and render identically
 * in an <img> tag on both Cloudflare and Netlify. The width argument is
 * kept so call sites can keep stating the size they display at. */
export function img(name: string, width: number) {
  void width;
  return `/img/${name}.svg`;
}
