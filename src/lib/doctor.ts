import { probe } from "@/lib/scanner";
import * as Network from "expo-network";
import { gateway } from "../../modules/net-ping";

export type Step = { title: string; status: "ok" | "warn" | "fail"; detail: string };

async function canLoad(url: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    await fetch(url, { signal: controller.signal, cache: "no-store" });
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

// true if at least one address loads
const anyLoads = async (urls: string[]) => (await Promise.all(urls.map(canLoad))).includes(true);

export async function diagnose(report: (step: Step) => void) {
  const add = (title: string, status: Step["status"], detail: string) => report({ title, status, detail });

  const state = await Network.getNetworkStateAsync();
  if (!state.isConnected) return add("Network", "fail", "Not connected. Turn on Wi-Fi or mobile data, and check airplane mode.");
  const wifi = state.type === Network.NetworkStateType.WIFI;
  add("Network", "ok", `Connected (${state.type}).`);

  const ip = await Network.getIpAddressAsync();
  if (ip === "0.0.0.0" || ip.startsWith("169.254.")) {
    return add("IP address", "fail", "No valid address: DHCP probably failed. Reconnect to Wi-Fi or restart the router.");
  }
  add("IP address", "ok", ip);

  // Tested first, because it also tells us about the router
  const byIp = await anyLoads(["https://1.1.1.1/cdn-cgi/trace", "https://8.8.8.8/resolve?name=google.com"]);

  if (wifi) {
    const router = await gateway();
    if (router) add("Router", "ok", `The router answers (${router}).`);
    else {
      const base = ip.split(".").slice(0, 3).join(".");
      const tries = [1, 254].flatMap((host) => [53, 80, 443].map((port) => probe(`${base}.${host}`, port)));
      const answered = (await Promise.all(tries)).some((s) => s !== "none");
      if (answered) add("Router", "ok", "The router answers.");
      else if (byIp) add("Router", "ok", "It ignored direct requests, but your internet works through it.");
      else add("Router", "warn", "No answer from the router. It may ignore requests.");
    }
  }

  const byName = await anyLoads(["https://www.google.com/generate_204", "https://www.cloudflare.com"]);

  if (byIp) add("Internet", "ok", "Public servers are reachable by IP address.");
  else if (byName) add("Internet", "warn", "Websites work, but the direct IP test was blocked, maybe by a firewall.");
  else add("Internet", "fail", "No access beyond your network. Restart the router, then contact your provider.");

  if (byName) add("DNS and web", "ok", "Names resolve and websites load.");
  else add("DNS and web", "fail", byIp
    ? "IP works but names don't. Check the DNS settings (try 1.1.1.1), a login page, or the phone's date."
    : "Websites don't load either.");
}