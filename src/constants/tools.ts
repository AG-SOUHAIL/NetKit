import { Ionicons } from "@expo/vector-icons";

export const CATEGORIES = ["All", "Addressing", "Reference", "Converters", "Lookup"] as const;

export type Tool = {
  id: string;
  name: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
  category: Exclude<(typeof CATEGORIES)[number], "All">;
};

export const TOOLS: Tool[] = [
  { id: "subnet", name: "Subnet calculator", description: "Hosts, mask and ranges", icon: "calculator-outline", route: "/tools/subnet", category: "Addressing" },
  { id: "vlsm", name: "VLSM planner", description: "Split a network by need", icon: "git-branch-outline", route: "/tools/vlsm", category: "Addressing" },
  { id: "converter", name: "Base converter", description: "Binary, decimal, hex", icon: "swap-horizontal-outline", route: "/tools/converter", category: "Converters" },
  { id: "ports", name: "Port numbers", description: "Common services", icon: "list-outline", route: "/tools/ports", category: "Reference" },
  { id: "dns", name: "DNS lookup", description: "Records and server compare", icon: "globe-outline", route: "/tools/dns", category: "Lookup" },
  { id: "cisco", name: "Cisco commands", description: "Searchable cheat sheet", icon: "terminal-outline", route: "/tools/cisco", category: "Reference" },
  { id: "speed", name: "Speed test", description: "Ping, download, upload", icon: "speedometer-outline", route: "/tools/speed", category: "Lookup" },
  { id: "myip", name: "My public IP", description: "Provider and location", icon: "location-outline", route: "/tools/myip", category: "Lookup" },
  { id: "scanner", name: "Network scanner", description: "Devices in an IP range", icon: "scan-outline", route: "/tools/scanner", category: "Lookup" },
  { id: "doctor", name: "Connection doctor", description: "Find what is broken", icon: "medkit-outline", route: "/tools/doctor", category: "Lookup" },
  { id: "guide", name: "Troubleshooting", description: "Fix it step by step", icon: "construct-outline", route: "/tools/guide", category: "Reference" },
  { id: "journey", name: "Packet journey", description: "Watch a web request travel", icon: "paper-plane-outline", route: "/tools/journey", category: "Lookup" },
  { id: "ping", name: "Ping & trace", description: "Ping, traceroute, TCP port", icon: "pulse-outline", route: "/tools/ping", category: "Lookup" },
  { id: "toolbox", name: "Unit toolbox", description: "Data, masks, dBm, text and time", icon: "cube-outline", route: "/tools/toolbox", category: "Converters" },
  { id: "whois", name: "WHOIS lookup", description: "Who holds a domain or IP", icon: "id-card-outline", route: "/tools/whois", category: "Lookup" },
];