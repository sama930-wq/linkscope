import { lookup } from "dns/promises";
import { isIP } from "net";

const BLOCKED_HOSTNAMES = new Set(["localhost", "localhost.localdomain"]);

function isPrivateIp(ip: string) {
  // IPv4 private/link-local/loopback ranges
  if (ip.startsWith("10.") || ip.startsWith("127.") || ip.startsWith("169.254.")) return true;
  if (ip.startsWith("192.168.")) return true;
  const m = ip.match(/^172\.(\d+)\./);
  if (m) {
    const n = Number(m[1]);
    if (n >= 16 && n <= 31) return true;
  }
  // IPv6 loopback/link-local/unique-local
  const v6 = ip.toLowerCase();
  if (v6 === "::1" || v6.startsWith("fe80:") || v6.startsWith("fc") || v6.startsWith("fd")) return true;
  return false;
}

export async function assertSafeUrl(input: string): Promise<URL> {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error("Invalid URL");
  }
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only http/https URLs are allowed");
  }
  const hostname = url.hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith(".local")) {
    throw new Error("Local hostnames are not allowed");
  }
  // If hostname is an IP literal, validate directly
  if (isIP(hostname)) {
    if (isPrivateIp(hostname)) throw new Error("Private IP targets are not allowed");
    return url;
  }
  // Resolve DNS and block private targets (basic SSRF guard)
  const results = await lookup(hostname, { all: true, verbatim: true });
  if (!results.length) throw new Error("Hostname could not be resolved");
  for (const r of results) {
    if (isPrivateIp(r.address)) throw new Error("Private network targets are not allowed");
  }
  return url;
}
