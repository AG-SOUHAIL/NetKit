import { calculateSubnet } from "@/lib/subnet";

const toNumber = (ip: string) => ip.split(".").reduce((t, p) => t * 256 + Number(p), 0);
const toIp = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");

export function planVlsm(ip: string, prefix: string, hostsText: string) {
  const base = calculateSubnet(ip, prefix);
  if (!base) return { error: "Enter a valid network address and prefix." };

  const needs = hostsText.split(/[\s,;]+/).filter(Boolean).map(Number);
  if (!needs.length || needs.some((n) => !Number.isInteger(n) || n < 1)) {
    return { error: "Enter host counts such as 50, 20, 10." };
  }

  const start = toNumber(base.network);
  const total = 2 ** (32 - Number(prefix));
  let used = 0;
  const subnets = [];

  // Largest first, so every block starts on a valid boundary
  for (const need of [...needs].sort((a, b) => b - a)) {
    // +2 for the network and broadcast addresses
    const bits = Math.ceil(Math.log2(need + 2));
    const size = 2 ** bits;
    if (used + size > total) return { error: `Not enough space in this /${prefix} network.` };

    const p = 32 - bits;
    const details = calculateSubnet(toIp(start + used), String(p))!;
    subnets.push({ need, prefix: p, ...details });
    used += size;
  }

  return { network: base.network, subnets, free: total - used };
}