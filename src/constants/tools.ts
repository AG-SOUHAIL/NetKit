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
  { id: "dns", name: "DNS lookup", description: "Find domain records", icon: "globe-outline", route: "/tools/dns", category: "Lookup" },
  { id: "cisco", name: "Cisco commands", description: "Searchable cheat sheet", icon: "terminal-outline", route: "/tools/cisco", category: "Reference" },
];