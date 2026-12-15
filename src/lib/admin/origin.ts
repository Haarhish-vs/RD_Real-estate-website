import "server-only";

export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    return false;
  }

  try {
    const originUrl = new URL(origin);
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const forwardedProtocol = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const requestHost = forwardedHost || request.headers.get("host") || new URL(request.url).host;
    const requestProtocol =
      forwardedProtocol || new URL(request.url).protocol.replace(/:$/, "");
    return (
      originUrl.host.toLowerCase() === requestHost.toLowerCase() &&
      originUrl.protocol === `${requestProtocol}:`
    );
  } catch {
    return false;
  }
}
