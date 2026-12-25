const SERVER = "https://speed.cloudflare.com";
const WARMUP = 2000; // ms ignored in the final result
const MEASURE = 6000; // ms measured
const WORKERS = 4; // requests running at the same time

type Live = (mbps: number) => void;

const toMbps = (bytes: number, ms: number) => (bytes * 8) / (ms / 1000) / 1_000_000;

// XMLHttpRequest reports progress while the data is still moving
function measure(upload: boolean, onLive: Live) {
  return new Promise<number>((resolve, reject) => {
    const size = upload ? 2_000_000 : 10_000_000;
    const body = upload ? "0".repeat(size) : null;
    const active = new Set<XMLHttpRequest>();
    const started = Date.now();
    let total = 0;
    let mark: { time: number; total: number } | null = null; // end of warm-up
    let previous = { time: started, total: 0 };
    let running = true;

    const send = () => {
      const xhr = new XMLHttpRequest();
      let last = 0;
      const count = (loaded: number) => {
        total += loaded - last;
        last = loaded;
      };

      const path = upload ? "__up" : "__down";
      xhr.open(upload ? "POST" : "GET", `${SERVER}/${path}?bytes=${size}&r=${Math.random()}`);
      if (upload) {
        xhr.setRequestHeader("Content-Type", "application/octet-stream");
        xhr.upload.onprogress = (e) => count(e.loaded);
      } else {
        xhr.responseType = "blob";
        xhr.onprogress = (e) => count(e.loaded);
      }
      xhr.onload = () => {
        active.delete(xhr);
        if (xhr.status !== 200) return;
        count(size);
        if (running) send(); // start the next one
      };
      xhr.onerror = () => active.delete(xhr);
      active.add(xhr);
      xhr.send(body);
    };

    // Live speed, 4 times per second
    const sampler = setInterval(() => {
      const now = Date.now();
      onLive(toMbps(total - previous.total, now - previous.time));
      previous = { time: now, total };
      if (!mark && now - started >= WARMUP) mark = { time: now, total };
    }, 250);

    setTimeout(() => {
      running = false;
      clearInterval(sampler);
      const bytes = mark ? total - mark.total : 0;
      const ms = mark ? Date.now() - mark.time : 1;
      active.forEach((xhr) => xhr.abort());
      if (bytes > 0) resolve(toMbps(bytes, ms));
      else reject(new Error("No data measured"));
    }, WARMUP + MEASURE);

    for (let i = 0; i < WORKERS; i++) send();
  });
}

export async function testPing() {
  const times: number[] = [];
  for (let i = 0; i < 5; i++) {
    const start = Date.now();
    const response = await fetch(`${SERVER}/__down?bytes=0&r=${Math.random()}`);
    if (!response.ok) throw new Error("Server error");
    times.push(Date.now() - start);
  }
  return times.sort((a, b) => a - b)[2];
}

export const testDownload = (onLive: Live) => measure(false, onLive);
export const testUpload = (onLive: Live) => measure(true, onLive);