// p = phone, r = router, d = DNS server, s = server
export type Node = "p" | "r" | "d" | "s";
export type Hop = { from: Node; to: Node; name: string; text: string };
export type Journey = { id: string; color: string; server: string; needsSite: boolean; hops: Hop[] };

// Each step is [route, name, explanation], so "ps" goes from phone to server
type Raw = [string, string, string];
const j = (id: string, color: string, server: string, steps: Raw[], needsSite = false): Journey => ({
  id, color, server, needsSite,
  hops: steps.map(([route, name, text]) => ({ from: route[0] as Node, to: route[1] as Node, name, text })),
});

const tcp = (port: number): Raw[] => [
  ["ps", "TCP SYN", `Can we open a connection on port ${port}?`],
  ["sp", "TCP SYN-ACK", "Yes, I'm ready."],
  ["ps", "TCP ACK", "The connection is open."],
];
const dns: Raw[] = [
  ["pd", "DNS query", "What is the IP of {site}?"],
  ["dp", "DNS answer", "{site} is at {ip}."],
];

export const JOURNEYS: Journey[] = [
  j("HTTPS", "#22C55E", "Web server", [...dns, ...tcp(443),
    ["ps", "TLS hello", "Let's agree on encryption keys."],
    ["sp", "Certificate", "Here is my certificate and key share."],
    ["ps", "HTTP GET", "Send me the page, encrypted."],
    ["sp", "200 OK", "Here is the page."],
  ], true),
  j("HTTP", "#84CC16", "Web server", [...dns, ...tcp(80),
    ["ps", "HTTP GET", "Send me the page. Anyone on the path can read this."],
    ["sp", "Response", "Here is the answer, unencrypted."],
    ["ps", "TCP FIN", "I'm done, let's close."],
  ], true),
  j("HTTP/3", "#14B8A6", "Web server", [...dns,
    ["ps", "QUIC Initial", "Connect and start encryption at once, over UDP 443."],
    ["sp", "QUIC Handshake", "Here is my certificate. We're connected."],
    ["ps", "HTTP/3 GET", "Send me the page."],
    ["sp", "200 OK", "Here is the page."],
  ], true),
  j("DNS", "#A855F7", "Web server", [...dns], true),
  j("Ping", "#06B6D4", "Web server", [...dns,
    ["ps", "ICMP echo request", "Are you there, {ip}?"],
    ["sp", "ICMP echo reply", "Yes. The round trip time is measured."],
  ], true),
  j("Traceroute", "#0EA5E9", "Destination", [
    ["pr", "TTL = 1", "This packet may only reach the first hop."],
    ["rp", "Time exceeded", "Router: it expired here, so now you know my address."],
    ["ps", "TTL = 2", "One hop further."],
    ["sp", "Destination reply", "You reached me. The path is complete."],
  ]),
  j("DHCP", "#F97316", "Server", [
    ["pr", "Discover", "Broadcast: I have no address. Is there a DHCP server?"],
    ["rp", "Offer", "You can have 192.168.1.20."],
    ["pr", "Request", "I'll take 192.168.1.20."],
    ["rp", "Acknowledge", "Confirmed, with mask, gateway, DNS and lease time."],
  ]),
  j("ARP", "#EAB308", "Server", [
    ["pr", "ARP request", "Broadcast: who has 192.168.1.1?"],
    ["rp", "ARP reply", "192.168.1.1 is at my MAC address."],
  ]),
  j("SSH", "#6366F1", "SSH server", [...tcp(22),
    ["ps", "Version", "I speak SSH-2."],
    ["sp", "Key exchange", "Here is my host key. Let's create session keys."],
    ["ps", "Authentication", "Here are my credentials, encrypted."],
    ["sp", "Success", "Access granted."],
    ["ps", "Command", "show ip interface brief"],
  ]),
  j("Telnet", "#EF4444", "Router CLI", [...tcp(23),
    ["sp", "Login prompt", "Username and password?"],
    ["ps", "Password", "Sent in clear text. Anyone on the path can read it."],
  ]),
  j("FTP", "#EC4899", "FTP server", [...tcp(21),
    ["ps", "USER and PASS", "Log me in (in clear text)."],
    ["sp", "230", "Logged in."],
    ["ps", "PASV", "Give me a port for the data."],
    ["sp", "227", "Connect to this port."],
    ["ps", "RETR", "Send me report.pdf."],
    ["sp", "File data", "Here is the file, on the data connection."],
  ]),
  j("SMTP", "#8B5CF6", "Mail server", [...tcp(587),
    ["ps", "EHLO", "Hello, I want to send an email."],
    ["ps", "STARTTLS", "Let's encrypt the session."],
    ["ps", "AUTH", "Here is my login."],
    ["ps", "MAIL, RCPT, DATA", "From, to, and the message."],
    ["sp", "250 OK", "Accepted for delivery."],
  ]),
  j("IMAP", "#D946EF", "Mail server", [...tcp(993),
    ["ps", "TLS", "Encrypt before anything else."],
    ["ps", "LOGIN", "Here is my account."],
    ["ps", "SELECT INBOX", "Open my inbox."],
    ["sp", "FETCH", "Here are your messages. They stay on the server."],
  ]),
  j("NTP", "#F59E0B", "Time server", [
    ["ps", "Time request", "What time is it? (UDP 123)"],
    ["sp", "Time reply", "Here are my timestamps. Correct your clock."],
  ]),
  j("SNMP", "#64748B", "Monitored device", [
    ["ps", "GET", "How long have you been up? (UDP 161)"],
    ["sp", "Response", "12 days."],
    ["sp", "Trap", "Alert, without being asked: an interface went down."],
  ]),
];