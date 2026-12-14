import { lookup } from "dns/promises";
import { isIP } from "net";

const BLOCKED_HOSTNAMES = new Set(["localhost", "localhost.localdomain"]);

function isPrivateV4(ip: string): boolean {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b, c] = p;
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 0 || b === 168)) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113)
  );
}

function isPrivateIp(raw: string): boolean {
  const ip = raw.toLowerCase().replace(/^\[|\]$/g, "");
  if (isIP(ip) === 4) return isPrivateV4(ip);
  if (isIP(ip) !== 6) return true;

  if (ip.startsWith("::ffff:")) {
    const tail = ip.slice(7);
    if (tail.includes(".")) return isPrivateV4(tail);
    const groups = tail.split(":");
    if (groups.length === 2 && groups.every((part) => /^[0-9a-f]{1,4}$/.test(part))) {
      const high = Number.parseInt(groups[0], 16);
      const low = Number.parseInt(groups[1], 16);
      return isPrivateV4([high >> 8, high & 255, low >> 8, low & 255].join("."));
    }
    return true;
  }

  if (ip === "::" || ip === "::1") return true;
  if (/^(fc|fd|fe[89ab]|ff)/.test(ip)) return true;
  if (!/^[23]/.test(ip)) return true;
  if (ip.startsWith("2001:db8:") || ip.startsWith("2001:0000:") || ip.startsWith("2002:")) return true;
  return false;
}

export async function assertSafeUrl(input: string): Promise<URL> {
  let url: URL;
  try { url = new URL(input); } catch { throw new Error("Invalid URL"); }
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Only http/https URLs are allowed");
  if (url.username || url.password) throw new Error("URLs with credentials are not allowed");

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (BLOCKED_HOSTNAMES.has(hostname) || hostname.endsWith(".local") || hostname.endsWith(".internal") || hostname === "metadata.google.internal") {
    throw new Error("Local hostnames are not allowed");
  }
  if (isIP(hostname)) {
    if (isPrivateIp(hostname)) throw new Error("Private IP targets are not allowed");
    return url;
  }
  const results = await lookup(hostname, { all: true, verbatim: true });
  if (!results.length) throw new Error("Hostname could not be resolved");
  for (const result of results) if (isPrivateIp(result.address)) throw new Error("Private network targets are not allowed");
  return url;
}
