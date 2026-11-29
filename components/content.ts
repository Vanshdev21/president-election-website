// All campaign copy lives here so it's easy to edit without touching layout.

export const CANDIDATE = {
  first: "VANSH",
  last: "KHUBCHANDANI",
  role: "for President",
  club: "Advanced Tech Club / Robotics",
  uni: "NIU",
  campaignEnds: "2026-11-28T23:59:59+05:30",
};

export const ROTATING = ["Learn.", "Build.", "Hack.", "Create.", "Repeat."];

export const TICKER = [
  "HACKING",
  "CRYPTO",
  "NETWORKS",
  "EMBEDDED SYSTEMS",
  "AI / ML",
  "ROBOTICS",
  "OPEN SOURCE",
  "HACKATHONS",
];

export const MISSING = [
  {
    title: "No hardware bench",
    text: "Arduino, Raspberry Pi, sensors, motors, a soldering iron — right now they live in someone's hostel drawer, if they exist at all.",
  },
  {
    title: "No safe hacking range",
    text: "Ethical hacking needs an isolated network and test devices. You can't (and shouldn't) practise Wi-Fi or CCTV security on the campus network.",
  },
  {
    title: "No compute",
    text: "Training an AI model on a laptop fan is not a strategy. We need shared machines that can actually run ML workloads.",
  },
  {
    title: "No home base",
    text: "Hackathon prep, late-night builds, demo days — all of it needs a room with power, desks and a door that's open to us.",
  },
];

export const ROADMAP = [
  {
    tag: "day_01",
    title: "Raise it. Loudly.",
    text: "Take the tech-lab demand to the administration formally — in writing, backed by signatures from every student who wants it.",
  },
  {
    tag: "build_mode",
    title: "Prove the demand",
    text: "Start building with what we already have: weekly build nights, workshops and mini-projects, so the need is visible, not theoretical.",
  },
  {
    tag: "spec.json",
    title: "Spec a real lab",
    text: "A concrete, costed proposal for a club tech lab — not a wishlist.",
    kit: [
      "Arduino + Pi kits",
      "Sensors & motors",
      "Soldering bench",
      "Isolated cyber range",
      "GPU workstation",
      "3D printer",
    ],
  },
  {
    tag: "git push --sponsors",
    title: "Fund it together",
    text: "Pitch to alumni, industry partners and sponsors so the cost doesn't sit on one budget line.",
  },
  {
    tag: "sudo open-lab",
    title: "Open it for everyone",
    text: "Student-run lab hours, a kit issue log, and a booking system — built by the club, for the club.",
  },
];

export const EXPLORE = [
  {
    icon: "code",
    title: "How Programming Languages Work",
    text: "Go under the hood: compilers, interpreters, memory — then write a tiny language of our own.",
    tags: ["compilers", "c", "rust", "python"],
  },
  {
    icon: "cube",
    title: "Build Your Own Projects & Tools",
    text: "Ship real things: CLIs, bots, web apps and dev tools that people on campus actually use.",
    tags: ["nextjs", "cli", "bots", "devtools"],
  },
  {
    icon: "btc",
    title: "Ethereum / Crypto",
    text: "Smart contracts, wallets, how blockchains really work — and create your own cryptocurrency on a testnet.",
    tags: ["solidity", "web3", "testnet"],
  },
  {
    icon: "wifi",
    title: "Ethical Hacking",
    text: "Wi-Fi, networks, CCTV — learn attacks to build defences, legally, in our own sandbox.",
    tags: ["ctf", "networking", "security"],
  },
  {
    icon: "chip",
    title: "Hardware Hacking",
    text: "Arduino & Raspberry Pi: sensors, circuits, firmware — make physical things think.",
    tags: ["arduino", "raspberrypi", "iot"],
  },
  {
    icon: "bot",
    title: "AI, Robotics & Real-World Builds",
    text: "Train models, wire them into robots and drones, and take them out of the notebook into the real world.",
    tags: ["ml", "robotics", "cv"],
  },
];

export const PERKS = [
  {
    icon: "laptop",
    title: "Hands-on Learning",
    text: "Less slides, more keyboards",
  },
  {
    icon: "users",
    title: "Real Projects",
    text: "Things that ship & get used",
  },
  {
    icon: "bolt",
    title: "Hackathons & Buildathons",
    text: "Compete, build, win",
  },
  {
    icon: "git",
    title: "Open Source Contribution",
    text: "Your code, on the world's repos",
  },
  {
    icon: "mentor",
    title: "Industry & Expert Mentorship",
    text: "Learn from people who build",
  },
];

export const STATS = [
  { value: "6", label: "tracks to explore" },
  { value: "5", label: "promises on the table" },
  { value: "1", label: "lab to fight for" },
  { value: "∞", label: "curiosity" },
];

export const BOOT = [
  "[ OK ] Mounting /dev/curiosity",
  "[ OK ] Loading modules: hacking crypto networks robotics ai_ml",
  "[ OK ] Starting campaign daemon: vansh-for-president.service",
  "[WARN] tech_lab: device not found",
  "[ OK ] Ready. Turn curiosity into creations.",
];
