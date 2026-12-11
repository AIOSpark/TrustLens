// SSRF protection - block dangerous URLs
const BLOCKED_DOMAINS = [
  "localhost",
  "127.0.0.1",
  "0.0.0.0",
  "192.168.",
  "10.",
  "172.16.",
  "172.17.",
  "172.18.",
  "172.19.",
  "172.20.",
  "172.21.",
  "172.22.",
  "172.23.",
  "172.24.",
  "172.25.",
  "172.26.",
  "172.27.",
  "172.28.",
  "172.29.",
  "172.30.",
  "172.31.",
  "169.254.",
  "127.",
  "metadata.google.internal",
  "metadata.google",
  "metadata",
];

const BLOCKED_SCHEMES = ["file", "gopher", "ftp"];

export function isUrlAllowed(url: string): { allowed: boolean; reason?: string } {
  try {
    const parsed = new URL(url);

    // Check scheme
    if (BLOCKED_SCHEMES.includes(parsed.protocol.replace(":", ""))) {
      return { allowed: false, reason: "Blocked scheme" };
    }

    // Check if it's HTTP or HTTPS only
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return { allowed: false, reason: "Only HTTP and HTTPS allowed" };
    }

    // Check hostname
    const hostname = parsed.hostname.toLowerCase();

    // Block private/restricted domains
    if (BLOCKED_DOMAINS.some(d => hostname === d || hostname.startsWith(d))) {
      return { allowed: false, reason: "Blocked domain" };
    }

    // Block internal IPs (simple check)
    if (isPrivateIp(hostname)) {
      return { allowed: false, reason: "Blocked private IP" };
    }

    return { allowed: true };
  } catch {
    return { allowed: false, reason: "Invalid URL" };
  }
}

function isPrivateIp(host: string): boolean {
  // Simple check for IP addresses
  if (!/^[\d.]+$/.test(host) && !/^[\da-fA-F:]+$/.test(host)) {
    return false;
  }

  // IPv4 private ranges
  const ip = host.split(".").map(Number);
  if (ip.length === 4 && ip.every(n => !isNaN(n))) {
    // 10.0.0.0/8
    if (ip[0] === 10) return true;
    // 172.16.0.0/12
    if (ip[0] === 172 && ip[1] >= 16 && ip[1] <= 31) return true;
    // 192.168.0.0/16
    if (ip[0] === 192 && ip[1] === 168) return true;
    // 169.254.0.0/16 (link-local)
    if (ip[0] === 169 && ip[1] === 254) return true;
    // 127.0.0.0/8 (loopback)
    if (ip[0] === 127) return true;
    // 0.0.0.0
    if (ip[0] === 0) return true;
  }

  // IPv6 loopback
  if (host === "::1" || host.toLowerCase() === "0:0:0:0:0:0:0:1") {
    return true;
  }

  return false;
}
