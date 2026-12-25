// Turns a 32-bit number back into "a.b.c.d"
const toIp = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");

export function calculateSubnet(ip: string, prefix: string) {
  const parts = ip.trim().split(".");
  const validIp = parts.length === 4 && parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255);
  if (!validIp || !/^\d{1,2}$/.test(prefix) || Number(prefix) > 32) return null;

  const p = Number(prefix);
  const address = parts.reduce((total, part) => total * 256 + Number(part), 0);
  const mask = p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0;
  const network = (address & mask) >>> 0;
  const broadcast = (network | ~mask) >>> 0;

  // /31 (point-to-point links) and /32 (one host) use every address
  const small = p >= 31;

  return {
    mask: toIp(mask),
    wildcard: toIp(~mask >>> 0),
    network: toIp(network),
    broadcast: p === 32 ? "None" : p === 31 ? "None (point-to-point)" : toIp(broadcast),
    firstHost: toIp(small ? network : network + 1),
    lastHost: toIp(small ? broadcast : broadcast - 1),
    hosts: small ? 2 ** (32 - p) : 2 ** (32 - p) - 2,
  };
}