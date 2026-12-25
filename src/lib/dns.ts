// Record types and their official numbers
export const RECORD_TYPES = { A: 1, AAAA: 28, CNAME: 5, MX: 15, NS: 2, TXT: 16 };
export type RecordType = keyof typeof RECORD_TYPES;

export type DnsRecord = { type: number; TTL: number; data: string };

export async function lookup(domain: string, type: RecordType): Promise<DnsRecord[]> {
  // Stop waiting after 8 seconds
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const url = `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${type}`;
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error("The DNS service didn't answer. Try again.");

    const data = await response.json();
    if (data.Status === 3) throw new Error("This domain doesn't exist.");
    if (data.Status !== 0) throw new Error("The DNS query failed.");

    return data.Answer ?? [];
  } finally {
    clearTimeout(timer);
  }
}