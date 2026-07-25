const STATIC_ASSET_BINDING = "ASSETS";

export default {
  async fetch(request, env) {
    const assets = env?.[STATIC_ASSET_BINDING];
    if (!assets || typeof assets.fetch !== "function") {
      return new Response("Static asset binding is unavailable.", { status: 503 });
    }

    const response = await assets.fetch(request);
    if (response.status !== 404 || !["GET", "HEAD"].includes(request.method)) {
      return response;
    }

    const indexUrl = new URL(request.url);
    indexUrl.pathname = "/index.html";
    indexUrl.search = "";
    return assets.fetch(new Request(indexUrl, { method: request.method, headers: request.headers }));
  },
};
