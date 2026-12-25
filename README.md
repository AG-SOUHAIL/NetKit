# NetKit

\<p align="center">   \<strong>Your Network Engineering Toolkit\</strong>   \<br />   A collection of practical networking tools, utilities, and learning resources — right in your pocket. \</p>

\<p align="center">   \<img src="[https://img.shields.io/badge/Version-1.1.0-blueviolet?style=for-the-badge](https://img.shields.io/badge/Version-1.1.0-blueviolet?style=for-the-badge)" />   \<img src="[https://img.shields.io/badge/Status-Beta-orange?style=for-the-badge](https://img.shields.io/badge/Status-Beta-orange?style=for-the-badge)" />   \<img src="[https://img.shields.io/badge/Platform-Android-green?style=for-the-badge](https://img.shields.io/badge/Platform-Android-green?style=for-the-badge)" />   \<img src="[https://img.shields.io/badge/Built%20with-Expo-4630EB?style=for-the-badge](https://img.shields.io/badge/Built%20with-Expo-4630EB?style=for-the-badge)" />   \<img src="[https://img.shields.io/badge/License-MIT-blue?style=for-the-badge](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)" /> \</p>

---

## About

**NetKit** is a mobile application developed to bring essential networking tools together in one place.

Designed primarily for network engineering students, IT enthusiasts, and networking professionals, NetKit simplifies everyday tasks such as subnet calculations, network diagnostics, IP lookups, and troubleshooting.

Whether you're studying networking concepts, working on practical assignments (TPs), configuring a lab, or diagnosing connectivity issues, NetKit aims to provide quick and accessible solutions without switching between multiple applications.

## Features

NetKit currently includes the following tools:

### Network Utilities

| Tool                  | Description                                                               |
| --------------------- | ------------------------------------------------------------------------- |
| **Speed Test**        | Test network performance, including ping, download, and upload speeds.    |
| **My Public IP**      | Retrieve your public IP address, ISP, and approximate location.           |
| **Network Scanner**   | Discover devices connected to your local Wi-Fi network.                   |
| **Connection Doctor** | Diagnose connectivity issues and identify potential problems.             |
| **Packet Journey**    | Visualize the journey of a web request across network layers and devices. |

### Network Calculators

| Tool                  | Description                                                                                   |
| --------------------- | --------------------------------------------------------------------------------------------- |
| **Subnet Calculator** | Calculate network address, broadcast address, subnet mask, usable host range, and host count. |
| **VLSM Planner**      | Divide a network into subnets based on required host capacities.                              |
| **Base Converter**    | Convert numbers between decimal, binary, and hexadecimal.                                     |

### Network Reference

| Tool                      | Description                                                                        |
| ------------------------- | ---------------------------------------------------------------------------------- |
| **Port Numbers**          | Search a reference list of commonly used network ports and services.               |
| **DNS Lookup**            | Retrieve DNS records, including A, AAAA, CNAME, MX, NS, and TXT.                   |
| **Cisco Commands**        | Browse a searchable Cisco IOS command cheat sheet with copy functionality.         |
| **Troubleshooting Guide** | Follow step-by-step instructions to diagnose and solve common networking problems. |

### Additional Features

- Search across available tools.
- Category-based filtering.
- Favorites for frequently used tools.
- Recently used tools.
- Network and IP information card.
- Rotating networking tips.
- Built-in explanations and references.
- Dark mode support.

## Screenshots

\<p align="center">
&#x20; \<!-- Add application screenshots here -->
\</p>

*Application screenshots will be added as development progresses.*

## Technology Stack

NetKit is built using modern mobile development technologies.

| Technology                 | Purpose                                       |
| -------------------------- | --------------------------------------------- |
| React Native               | Mobile application framework                  |
| Expo SDK 58                | Development and application build environment |
| TypeScript                 | Type-safe application development             |
| Expo Router                | File-based navigation                         |
| React Native Async Storage | Local data persistence                        |
| Expo Network               | Network information utilities                 |
| Ionicons                   | Application icons                             |
| EAS Build                  | Cloud application builds                      |

## Getting Started

Want to run NetKit locally or contribute to its development?

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/)
- [Git](https://git-scm.com/)
- npm
- An Android device or emulator
- [Expo Go](https://expo.dev/go/) or a compatible development build, depending on the features being tested.

### Installation

**1. Clone the repository**

```bash
git clone https://github.com/AG-SOUHAIL/NetKit.git
```

**2. Navigate to the project directory**

```bash
cd NetKit
```

**3. Install dependencies**

```bash
npm install
```

**4. Start the development server**

```bash
npx expo start
```

Follow the terminal instructions to open the application on your device or emulator.

## Android Build

NetKit uses [EAS Build](https://docs.expo.dev/build/introduction/) to generate Android application packages.

To generate an APK using the preview profile:

```bash
npx eas-cli@latest build --platform android --profile preview
```

Once the build completes, EAS provides a link to download and install the APK.

For more information about configuring EAS Build, refer to the [Expo documentation](https://docs.expo.dev/build/setup/).

## Project Structure

The project follows an Expo Router-based architecture.

```text
NetKit/
│
├── assets/                 # Images, icons and application assets
│
├── hooks/                  # Custom React hooks
│
├── src/
│   ├── app/                # Application routes and screens
│   │   └── tools/          # Networking tool screens
│   │
│   ├── components/         # Reusable UI components
│   │
│   └── constants/          # Application constants and tool definitions
│
├── app.json                # Expo application configuration
├── eas.json                # EAS Build configuration
├── package.json            # Dependencies and scripts
├── tsconfig.json           # TypeScript configuration
└── README.md
```

## Privacy

NetKit uses device networking capabilities and external services for certain features.

- Favorites and recently used tools are stored locally on the device.
- DNS queries are sent to Google Public DNS.
- Network diagnostic features may communicate with external services to retrieve the information they need.
- Network scanning operates on the local network and depends on Android permissions and device/network limitations.

Avoid using the application to scan networks or devices without proper authorization.

## Roadmap

NetKit is actively evolving. Planned improvements include:

- [ ] Additional subnetting and addressing tools.
- [ ] More network diagnostic utilities.
- [ ] Expanded Cisco IOS command reference.
- [ ] Improved network visualization and packet-flow explanations.
- [ ] More troubleshooting scenarios.
- [ ] UI/UX improvements.
- [ ] Additional networking learning resources.

## Contributing

Suggestions, bug reports, and contributions are welcome!

If you have an idea for a new networking tool or discover an issue:

1. Fork the repository.
2. Create a new branch.
3. Make your changes.
4. Submit a pull request.

You can also report bugs or suggest features through [GitHub Issues](https://github.com/AG-SOUHAIL/NetKit/issues).

## Author

**Souhail Agouri**

Network Engineering Student | ENSA Tanger

Interested in networking, infrastructure, system administration, and software development.

- GitHub: [@AG-SOUHAIL](https://github.com/AG-SOUHAIL)

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

\<p align="center">
&#x20; \<strong>NetKit\</strong>
&#x20; \<br />
&#x20; Built for learning. Designed for networking.
\</p>
