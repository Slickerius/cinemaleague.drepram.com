export async function onRequest({ request }) {
  const upstreamUrl = new URL("/health", "https://cinenations.drepram.com");
  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("connection");
  const upstream = await fetch(new Request(upstreamUrl, { method: request.method, headers }));
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: upstream.headers,
  });
}
