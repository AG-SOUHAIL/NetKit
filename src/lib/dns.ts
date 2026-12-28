import TcpSocket from "react-native-tcp-socket";

// Record types and their official numbers
export const RECORD_TYPES = { A: 1, AAAA: 28, CNAME: 5, MX: 15, NS: 2, TXT: 16 };
export type RecordType = keyof typeof RECORD_TYPES;

export type DnsRecord = { type: number; TTL: number; data: string };

// Ask Google Public DNS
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

// Builds the question, with the 2-byte length that DNS over TCP needs
function buildQuery(domain: string, type: number) {
  const name: number[] = [];
  for (const label of domain.replace(/\.$/, "").split(".")) {
    if (!/^[A-Za-z0-9_-]{1,63}$/.test(label)) throw new Error("This name isn't valid.");
    name.push(label.length, ...label.split("").map((ch) => ch.charCodeAt(0)));
  }
  const id = Math.floor(Math.random() * 65536);
  const message = [id >> 8, id & 255, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, ...name, 0, 0, type, 0, 1];
  return new Uint8Array([message.length >> 8, message.length & 255, ...message]);
}

// Reads a name, following compression pointers
function readName(m: number[], pos: number): [string, number] {
  const labels: string[] = [];
  let end = -1;
  let jumps = 0;
  while (m[pos]) {
    if ((m[pos] & 0xc0) === 0xc0) {
      if (end < 0) end = pos + 2;
      pos = ((m[pos] & 0x3f) << 8) | m[pos + 1];
      if (++jumps > 20) throw new Error("The server sent a bad answer.");
      continue;
    }
    labels.push(String.fromCharCode(...m.slice(pos + 1, pos + 1 + m[pos])));
    pos += m[pos] + 1;
  }
  return [labels.join("."), end < 0 ? pos + 1 : end];
}

function parseAnswer(m: number[]): DnsRecord[] {
  const u16 = (p: number) => (m[p] << 8) | m[p + 1];
  const code = m[3] & 15;
  if (code === 3) throw new Error("This domain doesn't exist.");
  if (code !== 0) throw new Error(`The server refused or failed the query (code ${code}).`);

  let pos = 12;
  for (let i = 0; i < u16(4); i++) pos = readName(m, pos)[1] + 4; // skip the question

  const records: DnsRecord[] = [];
  for (let i = 0; i < u16(6); i++) {
    pos = readName(m, pos)[1];
    const type = u16(pos);
    const TTL = u16(pos + 4) * 65536 + u16(pos + 6);
    const length = u16(pos + 8);
    const start = pos + 10;
    pos = start + length;

    let data = "";
    if (type === 1) data = m.slice(start, pos).join(".");
    else if (type === 28) data = Array.from({ length: 8 }, (_, j) => u16(start + j * 2).toString(16)).join(":");
    else if (type === 5 || type === 2) data = readName(m, start)[0];
    else if (type === 15) data = `${u16(start)} ${readName(m, start + 2)[0]}`;
    else if (type === 16) {
      for (let p = start; p < pos; p += m[p] + 1) data += String.fromCharCode(...m.slice(p + 1, p + 1 + m[p]));
    } else continue;

    records.push({ type, TTL, data });
  }
  return records;
}

// Ask a server you choose, over TCP port 53
export function lookupServer(server: string, domain: string, type: RecordType) {
  return new Promise<DnsRecord[]>((resolve, reject) => {
    const query = buildQuery(domain, RECORD_TYPES[type]);
    const received: number[] = [];
    let done = false;

    const finish = (action: () => void) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      action();
      try {
        socket.destroy();
      } catch {}
    };
    const fail = () => finish(() => reject(new Error("No answer on TCP port 53.")));
    const timer = setTimeout(fail, 5000);

    const socket = TcpSocket.createConnection({ host: server, port: 53 }, () => socket.write(query));
    socket.on("error", fail);
    socket.on("close", fail);
    socket.on("data", (chunk) => {
      for (const byte of chunk as unknown as Uint8Array) received.push(byte);
      const length = (received[0] << 8) | received[1];
      if (received.length < 2 || received.length < length + 2) return; // wait for the rest
      finish(() => {
        try {
          resolve(parseAnswer(received.slice(2, length + 2)));
        } catch (e) {
          reject(e);
        }
      });
    });
  });
}