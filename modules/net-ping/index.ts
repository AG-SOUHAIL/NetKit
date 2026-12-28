import { requireNativeModule } from "expo";

const NetPing = requireNativeModule("NetPing");

export type Reply = { kind: "reply" | "hop" | "none"; ip?: string; time?: number };

export const tcp = (host: string, port: number): Promise<"open" | "closed" | "none"> => NetPing.tcp(host, port);

export async function ping(host: string, ttl = 64): Promise<Reply> {
  const out: string = await NetPing.ping(host, ttl);
  if (/unknown host|Invalid argument/i.test(out)) throw new Error("Unknown or invalid host.");

  const reply = out.match(/bytes from ([\d.]+).*time=([\d.]+)/);
  if (reply) return { kind: "reply", ip: reply[1], time: Number(reply[2]) };

  const hop = out.match(/From ([\d.]+).*Time to live exceeded/i);
  if (hop) return { kind: "hop", ip: hop[1] };

  return { kind: "none" };
}

// The first router on the way out, or undefined if it doesn't answer
export const gateway = () =>
  ping("8.8.8.8", 1)
    .then((r) => (r.kind === "hop" ? r.ip : undefined))
    .catch(() => undefined);