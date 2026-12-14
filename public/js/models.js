const box = (pos, size, color, extra = {}) => ({
    shape: "box",
    pos,
    size,
    color,
    ...extra,
});
const cyl = (pos, size, color, extra = {}) => ({
    shape: "cyl",
    pos,
    size,
    color,
    ...extra,
});
const part = (name, info, explode, meshes) => ({
    name,
    info,
    explode,
    meshes,
});
const range = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const PCB = "#0b2a4a";
const GOLD = "#e0b354";
const METAL = "#aeb8cc";
const DARK = "#161b2b";
const BLACK = "#0b0d14";
const BLUE = "#2f6bff";
const CYAN = "#35d6ff";
/** A fan in the XY plane, facing +Z. */
function fan(center, radius, speed) {
    const [x, y, z] = center;
    return [
        cyl([x, y, z - 0.06], [radius * 2.15, radius * 2.15, 0.1], BLACK),
        ...range(9, (i) => {
            const a = (i / 9) * Math.PI * 2;
            return box([x + Math.cos(a) * radius * 0.55, y + Math.sin(a) * radius * 0.55, z + 0.05], [radius * 0.85, radius * 0.3, 0.05], "#3a4560", { rz: a + 0.35, pivot: center, speed });
        }),
        cyl([x, y, z + 0.1], [radius * 0.5, radius * 0.5, 0.14], BLUE, { glow: 0.5 }),
    ];
}
const cpu = {
    id: "cpu",
    name: "Processor (CPU)",
    summary: "Executes instructions. Everything a program does passes through it.",
    distance: 8,
    parts: [
        part("Substrate", "The circuit board that carries the silicon die and routes its signals to the socket.", [0, 0, -0.9], [box([0, 0, 0], [3.2, 3.2, 0.16], "#0f4a3f")]),
        part("Contact pads", "Gold pads that connect the processor to the pins of the motherboard socket.", [0, 0, -2], range(100, (i) => box([-1.35 + (i % 10) * 0.3, -1.35 + Math.floor(i / 10) * 0.3, -0.11], [0.14, 0.14, 0.06], GOLD))),
        part("Silicon die", "The chip itself: cores, cache and memory controller made of billions of transistors.", [0, 0, 0.3], [
            box([0, 0, 0.13], [1.5, 1.5, 0.1], "#27335a"),
            ...range(8, (i) => box([-0.48 + (i % 4) * 0.32, -0.3 + Math.floor(i / 4) * 0.6, 0.19], [0.26, 0.42, 0.03], BLUE, {
                glow: 0.55,
            })),
            box([0, 0, 0.19], [1.25, 0.1, 0.03], CYAN, { glow: 0.8 }),
        ]),
        part("Heat spreader", "A metal lid that protects the die and moves its heat into the cooler.", [0, 0, 1.7], [box([0, 0, 0.3], [2.3, 2.3, 0.14], METAL), box([0, 0, 0.4], [1.9, 1.9, 0.08], "#c6cede")]),
    ],
};
const gpu = {
    id: "gpu",
    name: "Graphics card (GPU)",
    summary: "Thousands of small cores that work in parallel on graphics and math.",
    distance: 10,
    parts: [
        part("Circuit board", "Holds the graphics chip, video memory and power stages.", [0, 0, -1], [
            box([0, 0, -0.25], [5.4, 2.3, 0.1], PCB),
            box([2.75, 0, -0.1], [0.12, 2.5, 0.8], METAL),
        ]),
        part("Heatsink", "Many thin fins give the heat a large surface to leave through.", [0, 0, 0.3], range(26, (i) => box([-2.45 + i * 0.196, 0, 0.02], [0.07, 2.05, 0.4], METAL))),
        part("Fans", "Push air through the heatsink. They slow down or stop when the card is cool.", [0, 0, 1.8], [
            box([0, 1.13, 0.4], [5.3, 0.12, 0.32], DARK),
            box([0, -1.13, 0.4], [5.3, 0.12, 0.32], DARK),
            box([0, 0, 0.4], [0.3, 2.3, 0.3], DARK),
            ...fan([-1.4, 0, 0.42], 0.95, 6),
            ...fan([1.4, 0, 0.42], 0.95, 6),
        ]),
        part("PCIe connector", "Gold fingers that carry data and some power from the motherboard.", [0, -1.1, -1], range(18, (i) => box([-1.7 + i * 0.13, -1.3, -0.25], [0.08, 0.34, 0.08], GOLD))),
        part("RGB strip", "Decorative lighting along the edge.", [0, 1, 0.6], [
            box([-0.6, 1.22, 0.4], [3, 0.05, 0.1], CYAN, { glow: 1 }),
        ]),
    ],
};
const ram = {
    id: "ram",
    name: "Memory (RAM)",
    summary: "Fast, temporary working space. It is emptied when the power goes off.",
    distance: 10,
    parts: [
        part("Board", "Connects the memory chips to the motherboard.", [0, 0, -0.5], [box([0, 0, 0], [5.6, 1.4, 0.1], PCB)]),
        part("Memory chips", "Store each bit as a tiny charge that must be refreshed constantly.", [0, 0, 0.8], range(8, (i) => box([-2.3 + i * 0.65 + (i > 3 ? 0.05 : 0), 0.05, 0.11], [0.5, 0.75, 0.12], BLACK))),
        part("Heat spreader", "A thin metal shell that evens out temperature.", [0, 0, 2], [
            box([0, 0.2, 0.24], [5.5, 1.15, 0.08], "#1b2a57"),
            box([0, 0.55, 0.3], [4.6, 0.08, 0.04], BLUE, { glow: 0.9 }),
        ]),
        part("Contacts", "The notch in this edge stops the module being inserted the wrong way.", [0, -1, 0], range(38, (i) => box([-2.65 + i * 0.14 + (i > 18 ? 0.12 : 0), -0.8, 0], [0.08, 0.26, 0.1], GOLD))),
    ],
};
const ssd = {
    id: "ssd",
    name: "Solid-state drive (SSD)",
    summary: "Keeps files without power, with no moving parts.",
    distance: 9,
    parts: [
        part("Board", "The M.2 form factor plugs straight into the motherboard.", [0, 0, -0.8], [
            box([0, 0, 0], [5, 1.3, 0.08], PCB),
            cyl([2.5, 0, 0], [0.35, 0.35, 0.1], GOLD),
        ]),
        part("Controller", "Decides where data is written and spreads wear across the flash.", [-0.5, 0, 1.4], [
            box([-1.4, 0, 0.12], [0.85, 0.85, 0.14], METAL),
        ]),
        part("NAND flash", "Cells that trap electrons to hold your data.", [0.5, 0, 1.4], [
            box([0.1, 0, 0.12], [1.2, 0.95, 0.14], BLACK),
            box([1.55, 0, 0.12], [1.2, 0.95, 0.14], BLACK),
        ]),
        part("Edge connector", "Carries PCIe lanes to the processor.", [-1.3, 0, 0], range(7, (i) => box([-2.64, -0.45 + i * 0.15, 0], [0.3, 0.08, 0.09], GOLD))),
    ],
};
const motherboard = {
    id: "motherboard",
    name: "Motherboard",
    summary: "The board that powers and connects every other component.",
    distance: 11,
    parts: [
        part("Board", "Layers of copper traces between insulating material.", [0, 0, -1], [
            box([0, 0, 0], [5, 5.6, 0.14], "#0a1c3d"),
            ...range(7, (i) => box([-1.6 + i * 0.1, -0.4, 0.08], [0.025, 2.2, 0.01], BLUE, { glow: 0.6 })),
        ]),
        part("CPU socket", "Where the processor sits.", [0, 0.8, 1.6], [
            box([-0.4, 1.3, 0.14], [1.5, 1.5, 0.14], METAL),
            box([-0.4, 1.3, 0.23], [1, 1, 0.05], BLACK),
        ]),
        part("Memory slots", "Hold the RAM modules close to the processor.", [1.4, 0.3, 1], range(4, (i) => box([1 + i * 0.28, 1.1, 0.22], [0.13, 2.6, 0.3], i % 2 ? BLUE : DARK))),
        part("Expansion slots", "PCIe slots for graphics and other cards.", [0, -1.2, 1], range(3, (i) => box([-0.4, -0.6 - i * 0.7, 0.18], [3, 0.18, 0.22], i ? DARK : METAL))),
        part("Chipset", "Manages storage, USB and other slower connections.", [1.4, -0.8, 1.4], [
            box([1.5, -1.4, 0.2], [1, 1, 0.26], "#26314f"),
            box([1.5, -1.4, 0.34], [0.5, 0.08, 0.02], CYAN, { glow: 1 }),
        ]),
        part("Capacitors", "Smooth the power delivered to the processor.", [-1.6, 0.5, 1.2], range(7, (i) => cyl([-1.8, 0.2 + i * 0.35, 0.25], [0.24, 0.24, 0.36], METAL))),
    ],
};
const psu = {
    id: "psu",
    name: "Power supply (PSU)",
    summary: "Converts wall power into the steady voltages the parts need.",
    distance: 11,
    parts: [
        part("Case", "Never open a power supply: it can hold dangerous charge even when unplugged.", [0, 0, -1.2], [
            box([0, 0, -0.2], [3.6, 2.8, 1.4], DARK),
        ]),
        part("Fan", "Cools the internal electronics.", [0, 0, 1.6], fan([0, 0, 0.62], 1.15, 5)),
        part("Grill", "Keeps fingers and cables out of the fan.", [0, 0, 3], [
            ...range(7, (i) => box([0, -0.9 + i * 0.3, 0.86], [2.5, 0.04, 0.03], METAL)),
            box([0, 0, 0.86], [0.05, 2.2, 0.03], METAL),
        ]),
        part("Cables", "Carry 12 V, 5 V and 3.3 V to the components.", [1.4, 0, 0], range(6, (i) => box([2.4, -0.75 + i * 0.3, -0.2], [1.2, 0.12, 0.12], i % 2 ? BLUE : BLACK))),
    ],
};
const caseFan = {
    id: "fan",
    name: "Case fan",
    summary: "Moves cool air into the case and warm air out.",
    distance: 8,
    parts: [
        part("Frame", "Screws to the case. An arrow on its side shows the airflow direction.", [0, 0, -1.2], [-1, 1].flatMap((s) => [
            box([0, s * 1.45, 0], [3, 0.14, 0.6], DARK),
            box([s * 1.45, 0, 0], [0.14, 3, 0.6], DARK),
        ])),
        part("Rotor", "Angled blades turned by a small brushless motor.", [0, 0, 1], fan([0, 0, 0], 1.25, 7)),
        part("Corner pads", "Soft pads that reduce vibration.", [0, 0, 1.8], [-1, 1].flatMap((x) => [-1, 1].map((y) => cyl([x * 1.3, y * 1.3, 0.34], [0.34, 0.34, 0.1], BLUE)))),
    ],
};
export const MODELS = [cpu, gpu, ram, ssd, motherboard, psu, caseFan];
/** Laptop -> router -> ISP -> server, with a packet travelling between them. */
export const network = {
    id: "network",
    name: "A packet's journey",
    summary: "A request leaves your laptop, crosses your router and ISP, and reaches a server.",
    distance: 15,
    parts: [
        part("Laptop", "Your device splits the request into packets and addresses each one.", [0, 0, 0], [
            box([-5, -0.7, 0], [1.8, 0.12, 1.3], METAL),
            box([-5, 0.05, -0.65], [1.8, 1.3, 0.1], DARK),
            box([-5, 0.05, -0.59], [1.6, 1.1, 0.02], BLUE, { glow: 0.7 }),
        ]),
        part("Router", "Forwards packets from your home network to the internet and translates addresses.", [0, 0, 0], [
            box([-1.7, -0.6, 0], [1.6, 0.35, 1], DARK),
            cyl([-2.3, 0, -0.3], [0.08, 0.08, 1], METAL, { rz: 0 }),
            box([-2.3, -0.1, -0.3], [0.08, 0.8, 0.08], METAL),
            box([-1.1, -0.1, -0.3], [0.08, 0.8, 0.08], METAL),
            box([-1.7, -0.55, 0.51], [0.9, 0.07, 0.02], CYAN, { glow: 1, blink: (t) => (Math.sin(t * 8) > 0 ? 1 : 0.3) }),
        ]),
        part("ISP", "Your provider routes packets across its backbone toward the destination.", [0, 0, 0], range(3, (i) => box([1.7, -0.6 + i * 0.45, 0], [1.5, 0.35, 1], i === 1 ? "#1d2f63" : DARK))),
        part("Server", "Receives the packets, reassembles the request and sends a response back.", [0, 0, 0], [
            box([5, 0.1, 0], [1.3, 2.4, 1.2], DARK),
            ...range(7, (i) => box([5, -0.75 + i * 0.3, 0.61], [0.95, 0.08, 0.02], i % 2 ? CYAN : BLUE, {
                glow: 1,
                blink: (t) => (Math.sin(t * 5 + i * 2) > -0.2 ? 1 : 0.25),
            })),
        ]),
        part("Link", "Cable, fiber or radio that carries the packets.", [0, 0, 0], [
            box([0, -0.95, 0], [10, 0.05, 0.05], BLUE, { glow: 0.6 }),
        ]),
        part("Packet", "A small piece of data with source and destination addresses.", [0, 0, 0], range(3, (i) => box([-5, -0.95, 0], [0.3, 0.3, 0.3], CYAN, {
            glow: 1,
            move: (t) => [-5 + ((t * 2.4 + i * 3.3) % 10), -0.95, 0],
        }))),
    ],
};
export const datacenter = {
    id: "datacenter",
    name: "Data center",
    summary: "Rows of racks with shared power, cooling and network.",
    distance: 16,
    parts: [
        part("Floor", "Raised floors often carry cooling air and cables.", [0, 0, 0], [
            box([0, -1.75, 0], [10, 0.1, 6], "#070d22"),
        ]),
        ...range(8, (r) => {
            const x = -3.75 + (r % 4) * 2.5;
            const z = r < 4 ? -1.7 : 1.7;
            return part(`Rack ${r + 1}`, "A rack holds servers, switches and storage in standard-height units.", [0, 0, 0], [
                box([x, 0, z], [1.5, 3.4, 1.2], DARK),
                ...range(10, (i) => box([x - 0.2, -1.45 + i * 0.32, z + 0.61], [0.7, 0.06, 0.02], (i + r) % 3 ? BLUE : CYAN, {
                    glow: 1,
                    blink: (t) => (Math.sin(t * (3 + (i % 3)) + i * 1.7 + r) > -0.3 ? 1 : 0.2),
                })),
            ]);
        }),
    ],
};
