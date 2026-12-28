import { calculateSubnet } from "@/lib/subnet";

const toNumber = (ip: string) => ip.split(".").reduce((t, p) => t * 256 + Number(p), 0);
const toIp = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join(".");

// Accepts "Sales 50, IT 20" as well as "50 20 10"
function readNeeds(text: string) {
  const needs: { name: string; need: number }[] = [];
  for (const entry of text.split(/[,;\n]+/).map((e) => e.trim()).filter(Boolean)) {
    if (/^[\d\s]+$/.test(entry)) {
      for (const n of entry.split(/\s+/)) needs.push({ name: "", need: Number(n) });
    } else {
      const match = entry.match(/^(.*?)[\s:=]*\b(\d+)$/);
      if (!match) return null;
      needs.push({ name: match[1].trim(), need: Number(match[2]) });
    }
  }
  return needs.length && needs.every((n) => n.need > 0) ? needs : null;
}

export function planVlsm(ip: string, prefix: string, hostsText: string) {
  const base = calculateSubnet(ip, prefix);
  if (!base) return { error: "Enter a valid network address and prefix." };

  const needs = readNeeds(hostsText);
  if (!needs) return { error: "Enter values such as Sales 50, IT 20, 10." };

  const start = toNumber(base.network);
  const total = 2 ** (32 - Number(prefix));
  let used = 0;
  const subnets = [];

  // Largest first, so every block starts on a valid boundary
  for (const { name, need } of [...needs].sort((a, b) => b.need - a.need)) {
    // +2 for the network and broadcast addresses
    const bits = Math.ceil(Math.log2(need + 2));
    const size = 2 ** bits;
    if (used + size > total) return { error: `Not enough space in this /${prefix} network.` };

    const p = 32 - bits;
    const details = calculateSubnet(toIp(start + used), String(p))!;
    const vlan = (subnets.length + 1) * 10;
    subnets.push({ name: name || `VLAN${vlan}`, vlan, need, prefix: p, ...details });
    used += size;
  }

  return { network: base.network, subnets, free: total - used };
}

type Subnet = { name: string; vlan: number; network: string; mask: string; firstHost: string };

// The first host of each subnet becomes its gateway
export function ciscoConfig(subnets: Subnet[], port: string) {
  const safe = (name: string) => name.replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 28);
  const router = subnets.flatMap((s) => [
    `interface ${port}.${s.vlan}`,
    ` description ${s.name}`,
    ` encapsulation dot1Q ${s.vlan}`,
    ` ip address ${s.firstHost} ${s.mask}`,
    "exit",
    `ip dhcp excluded-address ${s.firstHost}`,
    `ip dhcp pool ${safe(s.name)}_${s.vlan}`,
    ` network ${s.network} ${s.mask}`,
    ` default-router ${s.firstHost}`,
    " dns-server 8.8.8.8",
    "exit",
  ]);
  const vlans = subnets.flatMap((s) => [`vlan ${s.vlan}`, ` name ${safe(s.name)}`, "exit"]);

  return [
    "! ROUTER",
    "enable",
    "configure terminal",
    `interface ${port}`,
    " no shutdown",
    "exit",
    ...router,
    "end",
    "",
    "! SWITCH (also set the port facing the router as a trunk)",
    "enable",
    "configure terminal",
    ...vlans,
    "end",
  ].join("\n");
}