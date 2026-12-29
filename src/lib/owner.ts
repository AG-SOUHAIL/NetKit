const cache: Record<string, string> = {};

const nameOf = (entity: any): string =>
  entity?.vcardArray?.[1]?.find((f: any) => f[0] === "fn")?.[3] ?? "";

// Says who an address belongs to
export async function ownerOf(ip: string, gateway?: string) {
  const [a, b] = ip.split(".").map(Number);
  if (ip === gateway) return "Your router";
  if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) {
    return "Private network (your LAN or provider)";
  }
  if (a === 100 && b >= 64 && b <= 127) return "Your provider (shared CGNAT address)";
  if (cache[ip]) return cache[ip];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`https://rdap.org/ip/${ip}`, {
      signal: controller.signal,
      headers: { Accept: "application/rdap+json", "User-Agent": "NetKit/1.0 (student project)" },
    });
    if (!response.ok) return "Public, owner unknown";
    const data = await response.json();
    const holder = nameOf(data.entities?.find((e: any) => e.roles?.includes("registrant")));
    const owner = [holder || data.name, data.country].filter(Boolean).join(", ");
    if (!owner) return "Public, owner unknown";
    cache[ip] = owner;
    return owner;
  } catch {
    return "Public, owner unknown";
  } finally {
    clearTimeout(timer);
  }
}