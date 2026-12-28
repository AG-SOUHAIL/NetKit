import { PORTS } from "@/constants/ports";
import TcpSocket from "react-native-tcp-socket";
import { ping } from "../../modules/net-ping";

const QUICK = [22, 23, 53, 80, 443, 445, 3389, 5555, 8080, 62078];
const FULL = [21, 22, 23, 25, 53, 80, 110, 139, 143, 443, 445, 515, 554, 631, 993, 995, 1883, 3306, 3389, 5000, 5555, 8000, 8080, 8443, 9100, 62078];
const EXTRA: Record<number, string> = { 139: "NetBIOS", 515: "Printer", 554: "RTSP video", 631: "IPP printing", 1883: "MQTT", 5555: "Android debug", 8080: "HTTP alt", 9100: "Printer", 62078: "Apple sync" };

export type Device = { ip: string; ports: number[] };

export const service = (port: number) =>
  `${port} ${EXTRA[port] ?? PORTS.find(([p]) => p === port)?.[1] ?? ""}`.trim();

export function guessType({ ports }: Device) {
  const has = (...list: number[]) => list.some((p) => ports.includes(p));
  if (has(9100, 515, 631)) return "Printer?";
  if (has(62078)) return "Apple mobile?";
  if (has(3389, 445)) return "Computer?";
  if (has(22)) return "Server or computer?";
  return "Unknown device";
}

export function probe(host: string, port: number) {
  return new Promise<"open" | "closed" | "none">((resolve) => {
    let socket: ReturnType<typeof TcpSocket.createConnection> | undefined;
    let done = false;
    const finish = (state: "open" | "closed" | "none") => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(state); // answer first, then clean up
      try {
        socket?.destroy();
      } catch {}
    };
    const timer = setTimeout(() => finish("none"), 1500);
    socket = TcpSocket.createConnection({ host, port }, () => finish("open"));
    socket.on("error", (e) => finish(/refused/i.test(String(e.message ?? e)) ? "closed" : "none"));
  });
}

export async function checkHost(ip: string, isRouter = false): Promise<Device | null> {
  const alive = ping(ip).then((r) => r.kind === "reply").catch(() => false);
  let states: Awaited<ReturnType<typeof probe>>[] = [];
  if (isRouter) {
    // One port at a time, so the router doesn't see a burst
    for (const port of QUICK) states.push(await probe(ip, port));
  } else {
    states = await Promise.all(QUICK.map((port) => probe(ip, port)));
  }
  if (states.every((s) => s === "none") && !(await alive)) return null;
  return { ip, ports: QUICK.filter((_, i) => states[i] === "open") };
}

// Longer port scan for one device
export async function scanPorts(ip: string) {
  const open: number[] = [];
  for (let i = 0; i < FULL.length; i += 6) {
    const group = FULL.slice(i, i + 6);
    const states = await Promise.all(group.map((port) => probe(ip, port)));
    open.push(...group.filter((_, j) => states[j] === "open"));
  }
  return open;
}