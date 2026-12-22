const canonicalHost = "cinemaleague.drepram.com";

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (url.hostname === "cl.drepram.com" || url.hostname === "cinema-nations.pages.dev") {
    url.hostname = canonicalHost;
    return Response.redirect(url, 308);
  }
  return next();
}
