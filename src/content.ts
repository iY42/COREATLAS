export interface Lesson {
  id: string;
  title: string;
  body: string;
}
export interface Path {
  title: string;
  lessons: Lesson[];
}

const path = (title: string, key: string, items: [string, string][]): Path => ({
  title,
  lessons: items.map(([t, body], i) => ({ id: `${key}-${i + 1}`, title: t, body })),
});

export const PATHS: Path[] = [
  path("Hardware basics", "hw", [
    ["The processor", "The CPU fetches an instruction, decodes it and executes it, billions of times per second. More cores let it run more tasks at the same time; cache keeps frequently used data close to the cores."],
    ["Memory and storage", "RAM is fast and temporary. An SSD or hard drive is slower but keeps data without power. A program is loaded from storage into RAM before the CPU can run it."],
    ["The motherboard", "It links every component. The socket must match the processor, the slots must match the memory generation, and the case must fit the board size."],
    ["Power and cooling", "Choose a power supply with headroom above the total draw of the system. Keep air flowing from the front of the case to the back and top, and clean dust regularly."],
  ]),
  path("Networking", "net", [
    ["IP addresses", "Every device on a network has an IP address. Private ranges such as 192.168.0.0/16 are used at home; the router shares one public address between devices."],
    ["DNS", "DNS turns a name such as example.com into an IP address. Answers are cached for a time set by the record's TTL."],
    ["TCP and UDP", "TCP sets up a connection and resends lost data. UDP just sends, which suits games and live streams where late data is useless."],
    ["HTTPS", "HTTPS is HTTP inside TLS. The server proves its identity with a certificate, and the traffic is encrypted against anyone in between."],
  ]),
  path("Cybersecurity", "sec", [
    ["Passwords and MFA", "Use a unique long password for every account, stored in a password manager, and add multi-factor authentication. Passkeys resist phishing best."],
    ["Phishing", "Check the real domain before signing in. Urgency, unexpected attachments and requests for codes are warning signs."],
    ["Updates and backups", "Updates close known holes. Keep at least one backup disconnected from the computer and test that you can restore it."],
    ["Least privilege", "Give each user and program only the access it needs, so one mistake or breach does less damage."],
  ]),
  path("Web security", "web", [
    ["Cross-site scripting", "XSS happens when untrusted text is treated as code. Insert text as text, not as HTML, and add a Content-Security-Policy as a second layer."],
    ["SQL injection", "Never build a query by joining strings with user input. Use parameterized queries."],
    ["Access control", "Check permissions on the server or database for every request. Hiding a button is not protection. In Supabase this means Row Level Security."],
    ["Secrets", "Keys that reach the browser are public. Keep service keys on the server and never commit them to Git."],
  ]),
];

export const GLOSSARY: [string, string][] = [
  ["API", "A defined way for programs to talk to each other."],
  ["Bandwidth", "How much data a link can carry per second."],
  ["BIOS / UEFI", "Firmware that starts the computer before the operating system."],
  ["Cache", "Small, very fast storage for data used often."],
  ["Core", "An independent execution unit inside a processor."],
  ["CSP", "Content-Security-Policy: a header that limits what a page may load and run."],
  ["DNS", "The system that maps names to IP addresses."],
  ["Encryption", "Scrambling data so only key holders can read it."],
  ["Firewall", "A filter that allows or blocks network traffic by rules."],
  ["GPU", "A processor built for massively parallel work."],
  ["Hash", "A fixed-size fingerprint of data that cannot practically be reversed."],
  ["JWT", "A signed token carrying claims. Signed is not the same as encrypted."],
  ["Latency", "The time it takes data to get from one point to another."],
  ["MFA", "Signing in with more than one kind of proof."],
  ["NVMe", "A fast protocol for SSDs over PCIe."],
  ["PCIe", "The high-speed bus for graphics cards and drives."],
  ["RAID", "Combining drives for speed or redundancy. It is not a backup."],
  ["RLS", "Row Level Security: database rules that decide who can see or change each row."],
  ["TLS", "The protocol that encrypts HTTPS."],
  ["VPN", "An encrypted tunnel to another network."],
];

export const SHEETS: [string, [string, string][]][] = [
  ["Git", [["git init", "Start a repository"], ["git status", "Show changes"], ["git add .", "Stage changes"], ["git commit -m \"msg\"", "Save a snapshot"], ["git switch -c name", "New branch"], ["git push -u origin main", "Upload"], ["git pull", "Download and merge"], ["git log --oneline", "Short history"]]],
  ["Linux", [["ls -la", "List all files"], ["cd dir", "Change directory"], ["cp -r a b", "Copy a folder"], ["mv a b", "Move or rename"], ["rm file", "Delete a file"], ["grep -r text .", "Search in files"], ["chmod 600 file", "Owner read/write only"], ["df -h", "Disk space"]]],
  ["HTTP status codes", [["200", "OK"], ["201", "Created"], ["301", "Moved permanently"], ["304", "Not modified"], ["400", "Bad request"], ["401", "Not authenticated"], ["403", "Forbidden"], ["404", "Not found"], ["429", "Too many requests"], ["500", "Server error"]]],
  ["TypeScript", [["type A = string | number", "Union"], ["interface User { id: number }", "Object shape"], ["value as const", "Literal types"], ["Partial<T>", "All fields optional"], ["Record<K, V>", "Typed map"], ["unknown", "Safe alternative to any"]]],
];
