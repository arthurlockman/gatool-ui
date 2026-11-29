const prefix = "/__gatool_api/";
const allowedPosts = /^(?:v3(?:\/firstglobal)?|ftc\/v2)\/\d{4}\/(?:queryAwards|queryHistory|queryRegionalTeamDetail|queryMedia|queryStatbotics)$/;

export function isAllowedPreviewRequest(req) {
  const { method, headers } = req;
  if (headers.authorization || headers.cookie) return false;
  if (headers.origin && headers.origin !== `http://${headers.host}`) return false;

  let pathname;
  try {
    pathname = decodeURIComponent(req.url.split("?")[0]);
  } catch (error) {
    if (error instanceof URIError) return false;
    throw error;
  }
  if (!pathname.startsWith(prefix) || /[%\\?#]/.test(pathname) ||
      /(?:^|\/)\.{1,2}(?:\/|$)/.test(pathname) ||
      Array.from(pathname).some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) {
    return false;
  }
  const path = pathname.slice(prefix.length);
  if (!/^(?:v3|ftc\/v2)\//.test(path) || /(?:^|\/)auth(?:\/|$)/i.test(path)) return false;
  if (method === "GET" || method === "HEAD") return true;
  return method === "POST" && allowedPosts.test(path) &&
    /^application\/json(?:\s*;|$)/i.test(headers["content-type"] || "");
}

export const previewProxy = {
  target: "https://api.gatool.org",
  changeOrigin: true,
  rewrite: (path) => path.replace(/^\/__gatool_api/, ""),
  bypass(req, res) {
    if (isAllowedPreviewRequest(req)) return;
    res.writeHead(403, { "Content-Type": "text/plain" });
    res.end("This local testing proxy only permits unauthenticated event-data requests.");
    return req.url;
  },
};
