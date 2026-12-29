# NetKit

### Your Network Engineering Toolkit

A collection of practical networking tools and learning resources, right in your pocket.

![Version](https://img.shields.io/badge/Version-1.2.2-blueviolet?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-Beta-orange?style=for-the-badge)
![Platform](https://img.shields.io/badge/Platform-Android-green?style=for-the-badge)
![Built with](https://img.shields.io/badge/Built%20with-Expo-4630EB?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)

---

## About

**NetKit** is an Android app that brings essential networking tools together, for network engineering students, IT enthusiasts and field checks.

## Features

### Diagnostics and lookup

| Tool | Description |
|---|---|
| **Ping & trace** | ICMP ping, traceroute and TCP port test. |
| **Network Scanner** | Find devices and open ports in your network or a chosen range (/22 to /32). |
| **Connection Doctor** | Diagnose connectivity, with real router detection. |
| **Speed Test** | Ping, download and upload speeds. |
| **DNS Lookup** | A, AAAA, CNAME, MX, NS and TXT records, with comparison against a DNS server you choose. |
| **WHOIS Lookup** | Registration details of a domain or IP address. |
| **My Public IP** | Public IP address, provider and approximate location. |
| **Packet Journey** | Visualize how a web request travels. |

### Calculators and converters

| Tool | Description |
|---|---|
| **Subnet Calculator** | Mask, network, broadcast, host range and count. |
| **VLSM Planner** | Split a network according to host needs. |
| **Base Converter** | Decimal, binary and hexadecimal. |
| **Unit Toolbox** | Data units, CIDR/mask, IP binary, dBm/mW, text encoding and transfer time. |

### Reference

| Tool | Description |
|---|---|
| **Port Numbers** | Searchable list of common ports. |
| **Cisco Commands** | Searchable IOS cheat sheet. |
| **Troubleshooting Guide** | Step-by-step fixes for common problems. |

The app also has tool search, categories, favorites, recent tools, settings, help pages and dark mode.

## Screenshots

| Home Screen | Network Tools |
|---|---|
| ![Home Screen](screenshots/home.jpeg) | ![Network Tools](screenshots/tools.jpeg) |

| Subnet Calculator | Speed Test |
|---|---|
| ![Subnet Calculator](screenshots/subnet.jpeg) | ![Speed Test](screenshots/speed.jpeg) |

## Technology Stack

React Native, Expo, TypeScript, Expo Router, Async Storage, react-native-tcp-socket, and a local Kotlin module (`net-ping`) for ping and port checks.

## Getting Started

You need Node.js, Git and an Android device. **Expo Go doesn't work**, because the app uses native code.

```bash
git clone https://github.com/AG-SOUHAIL/NetKit.git
cd NetKit
npm install
```

Build and install the development build, then start the server:

```bash
npx eas-cli@latest build --platform android --profile development
npx expo start --dev-client
```

The development build installs as **NetKit Dev**, next to the preview app.

To build the preview APK:

```bash
npx eas-cli@latest build --platform android --profile preview
```

## Project Structure

```text
NetKit/
├── assets/
├── hooks/
├── modules/net-ping/   # Kotlin ping and TCP check
├── src/
│   ├── app/            # screens (tools in app/tools)
│   ├── components/
│   ├── constants/
│   └── lib/            # networking logic
├── app.config.js
├── app.json
└── eas.json
```

## Limitations

- Android only.
- The scanner can't read MAC addresses, and silent devices may be missed.
- Custom DNS servers are queried over TCP port 53 only.
- Addressing tools are IPv4 only.

## Privacy

- Favorites, history, device names and scan results are stored on your device.
- DNS queries go to Google Public DNS, and to a custom server if you enter one.
- The speed test uses Cloudflare.
- Connection Doctor contacts Google and Cloudflare servers.
- Public IP and WHOIS lookups use external services.
- Wi-Fi details need location permission to show the network name. The card doesn't save or send them.
- Traceroute sends public hop addresses to rdap.org to find their owners.

Only scan networks and devices you are authorized to inspect.

## Roadmap

- [ ] LAN speed test.
- [ ] IPv6 subnet calculator.
- [ ] More ports and Cisco commands (STP, EtherChannel, NAT).
- [ ] Dated site reports with export.

## Contributing

Suggestions and bug reports are welcome through [GitHub Issues](https://github.com/AG-SOUHAIL/NetKit/issues).

## Author

**Souhail Agouri**, Network Engineering Student, ENSA Tanger. GitHub: [@AG-SOUHAIL](https://github.com/AG-SOUHAIL)

## License

MIT. See [LICENSE](LICENSE).