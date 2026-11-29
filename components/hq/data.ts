// HACKQUEST — single source of truth for labs, missions, ranks, achievements, flags and campaign copy.

export type LabId = "terminal" | "hacking" | "blockchain" | "fullstack" | "robotics" | "gamedev" | "ai";
export type Difficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export interface Lab {
  id: LabId;
  name: string;
  code: string;
  path: string;
  color: string;
  tagline: string;
  promise: string; // what Vansh will do as President, for this domain
}

export interface Mission {
  id: string;
  lab: LabId;
  title: string;
  difficulty: Difficulty;
  objective: string;
  instructions: string[];
  hints: string[];
  xp: number;
  requires?: string[];
  unlocks?: string; // tool id added to inventory
}

/* ------------------------------------------------------------------ config */
export const CONFIG = {
  /** Official election voting link. Leave empty until NIU shares one — no fake voting. */
  VOTE_URL: process.env.NEXT_PUBLIC_VOTE_URL || "",
  /** Public URL used for QR codes. Falls back to the current site origin. */
  SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || "",
  GITHUB: "https://github.com/Vanshdev21",
};

/* -------------------------------------------------------------------- labs */
export const LABS: Lab[] = [
  {
    id: "terminal", name: "Terminal OS", code: "TTY", path: "/", color: "#22d3ee",
    tagline: "Boot in. Scan the network. Breach the training box.",
    promise: "Help members contribute to GitHub and build portfolios that actually help in internships.",
  },
  {
    id: "hacking", name: "Cybersecurity Lab", code: "SEC", path: "/lab/hacking", color: "#ff3b6b",
    tagline: "Crack ciphers, sniff packets, build firewalls, hunt attackers.",
    promise: "Learn ethical hacking, network security and how devices like Wi-Fi routers and CCTV systems can be secured.",
  },
  {
    id: "blockchain", name: "Blockchain Lab", code: "WEB3", path: "/lab/blockchain", color: "#f7931a",
    tagline: "Mine blocks, break the chain, launch your own coin.",
    promise: "Explore blockchain, smart contracts and even build our own crypto projects.",
  },
  {
    id: "fullstack", name: "Full-Stack Lab", code: "DEV", path: "/lab/fullstack", color: "#a855f7",
    tagline: "Ship a website, fix broken JS, build an API, query a database.",
    promise: "Conduct practical coding sessions where we build projects instead of just watching presentations — and help beginners go from zero to their own websites, apps and tools.",
  },
  {
    id: "robotics", name: "Robotics Lab", code: "HW", path: "/lab/robotics", color: "#4ade80",
    tagline: "Wire an Arduino, read a sensor, program a rover through a maze.",
    promise: "Experiment with Arduino, Raspberry Pi, robotics and hardware projects.",
  },
  {
    id: "gamedev", name: "Game Dev Lab", code: "GAME", path: "/lab/gamedev", color: "#facc15",
    tagline: "Bend physics, tune the game loop, beat your own level.",
    promise: "Organise hackathons, coding competitions and team-based projects.",
  },
  {
    id: "ai", name: "AI Lab", code: "AI", path: "/lab/ai", color: "#38bdf8",
    tagline: "Train a neuron, build a mini language model, design an AI agent.",
    promise: "Explore AI, build AI agents and experiment with different AI models.",
  },
];
export const labById = (id: LabId) => LABS.find((l) => l.id === id)!;
export const PLAYABLE_LABS = LABS.filter((l) => l.id !== "terminal");

/* ---------------------------------------------------------------- missions */
export const MISSIONS: Mission[] = [
  // TERMINAL
  { id: "t-hello", lab: "terminal", title: "Hello, Operator", difficulty: "BEGINNER", xp: 20,
    objective: "Run your first command in HACKQUEST OS.",
    instructions: ["Click the terminal and type `help`, then press Enter."], hints: ["Literally type help."] },
  { id: "t-explore", lab: "terminal", title: "Map the Filesystem", difficulty: "BEGINNER", xp: 40, requires: ["t-hello"],
    objective: "Visit all five folders inside /home/operator.",
    instructions: ["Use `ls` to list folders and `cd <folder>` to enter one.", "`cd ..` goes back up. `pwd` shows where you are."],
    hints: ["The folders are projects, missions, crypto, robotics and security.", "Tab autocompletes folder names."] },
  { id: "t-scan", lab: "terminal", title: "Recon", difficulty: "BEGINNER", xp: 40, requires: ["t-hello"],
    objective: "Scan the simulated lab network and find the training box.",
    instructions: ["Run `scan`.", "Note the host marked TRAINING-BOX."], hints: ["It's on 10.13.37.0/24 — fully simulated, nothing real is touched."] },
  { id: "t-breach", lab: "terminal", title: "Breach the Training Box", difficulty: "INTERMEDIATE", xp: 100, requires: ["t-scan"], unlocks: "ssh-keys",
    objective: "Log in to the authorized training box and capture its flag.",
    instructions: ["Read the files in ~/security.", "Someone left credentials lying around — encoded.", "`connect <ip>` and enter the password."],
    hints: ["`cat security/README.txt`", "`decode security/notes.b64` decodes Base64.", "The box is 10.13.37.42."] },
  { id: "t-build", lab: "terminal", title: "Ship It", difficulty: "INTERMEDIATE", xp: 60, requires: ["t-hello"],
    objective: "Build something with the `build` command.",
    instructions: ["Run `build` to see what you can build.", "Some builds need tools you earn in the labs."],
    hints: ["`build portfolio` needs no tools."] },

  // HACKING
  { id: "h-caesar", lab: "hacking", title: "Intercepted Transmission", difficulty: "BEGINNER", xp: 50, unlocks: "cipher-wheel",
    objective: "Decrypt a message encrypted with a Caesar cipher.",
    instructions: ["Turn the cipher wheel until the text reads like English.", "Type the decrypted message and submit."],
    hints: ["Caesar ciphers shift every letter by the same amount.", "Try a shift of 3."] },
  { id: "h-password", lab: "hacking", title: "Unbreakable Password", difficulty: "BEGINNER", xp: 50,
    objective: "Craft a password the analyzer rates STRONG (never use a real one).",
    instructions: ["Type into the analyzer and watch entropy and crack time update.", "Reach a score of 4/4."],
    hints: ["Length beats complexity.", "A 4-word passphrase with a number and symbol works great."] },
  { id: "h-hash", lab: "hacking", title: "Hash Identification", difficulty: "BEGINNER", xp: 60, requires: ["h-caesar"],
    objective: "Identify the algorithm behind three leaked hashes.",
    instructions: ["Use the SHA-256 generator to see what a hash looks like.", "Match each hash to MD5, SHA-1 or SHA-256 by its length."],
    hints: ["MD5 = 32 hex chars, SHA-1 = 40, SHA-256 = 64."] },
  { id: "h-phish", lab: "hacking", title: "Phishing Inbox", difficulty: "INTERMEDIATE", xp: 80, requires: ["h-password"],
    objective: "Classify every email as phishing or legit.",
    instructions: ["Inspect sender domains, links and urgency.", "Mark each email, then submit."],
    hints: ["Look closely at the domain spelling.", "Real IT teams never ask for your password."] },
  { id: "h-packets", lab: "hacking", title: "Packet Capture", difficulty: "INTERMEDIATE", xp: 90, requires: ["h-hash"], unlocks: "packet-sniffer",
    objective: "Find the password leaked over unencrypted HTTP in a sample capture.",
    instructions: ["Filter packets by protocol.", "Open the suspicious packet to read its payload.", "Submit the leaked password."],
    hints: ["Filter for HTTP.", "Look for a POST to /login."] },
  { id: "h-firewall", lab: "hacking", title: "Firewall Architect", difficulty: "INTERMEDIATE", xp: 100, requires: ["h-packets"], unlocks: "firewall-kit",
    objective: "Write firewall rules that pass every security test.",
    instructions: ["Rules are checked top to bottom; the first match wins.", "Then the default policy applies.", "Run the tests until every one is green."],
    hints: ["Start with a default policy of DENY.", "Only the web server should be reachable from the internet, on 80 and 443.", "The CCTV camera's RTSP stream (554) should only be reachable from the LAN."] },
  { id: "h-webvuln", lab: "hacking", title: "Code Review: Find the Vulns", difficulty: "ADVANCED", xp: 120, requires: ["h-phish"],
    objective: "Identify the vulnerability in each code snippet.",
    instructions: ["Read each snippet as an attacker would.", "Pick the vulnerability class (or None) for each."],
    hints: ["String-concatenated SQL = injection.", "innerHTML with user input = XSS.", "MD5 for passwords = weak storage."] },
  { id: "h-forensics", lab: "hacking", title: "Digital Forensics", difficulty: "ADVANCED", xp: 130, requires: ["h-firewall"],
    objective: "Find the attacker's IP and the exact time they got in.",
    instructions: ["Read the auth log of a fictional server.", "Find the brute-force pattern and the first successful login from that IP."],
    hints: ["Many 'Failed password' lines from one IP…", "…followed by 'Accepted password' from the same IP."] },

  // BLOCKCHAIN
  { id: "b-hash", lab: "blockchain", title: "Avalanche Effect", difficulty: "BEGINNER", xp: 40,
    objective: "Find any input whose SHA-256 hash starts with 0.",
    instructions: ["Type anything. Watch the hash change completely with every character.", "Keep tweaking until the hash begins with 0."],
    hints: ["Add a number to the end and increase it: hello1, hello2…", "That guessing game is exactly what miners do."] },
  { id: "b-mine", lab: "blockchain", title: "Proof of Work", difficulty: "BEGINNER", xp: 70, requires: ["b-hash"], unlocks: "mining-rig",
    objective: "Mine every block so the whole chain is valid.",
    instructions: ["Each block needs a hash starting with 000.", "Press Mine to search for the right nonce.", "Each block stores the previous block's hash."],
    hints: ["Mine blocks left to right."] },
  { id: "b-tamper", lab: "blockchain", title: "Break the Chain", difficulty: "INTERMEDIATE", xp: 80, requires: ["b-mine"],
    objective: "Tamper with a transaction, watch the chain break, then repair it.",
    instructions: ["Edit the data in block #2 of a valid chain.", "See every later block turn invalid.", "Re-mine until the chain is valid again."],
    hints: ["Changing data changes the hash, which breaks every later block's 'prev' link."] },
  { id: "b-token", lab: "blockchain", title: "Launch Your Coin", difficulty: "INTERMEDIATE", xp: 100, requires: ["b-mine"],
    objective: "Create your own cryptocurrency and get a transfer mined.",
    instructions: ["Pick a name, symbol and supply, then deploy.", "Send coins to a demo wallet.", "Mine the pending transaction into a block."],
    hints: ["Transactions wait in the mempool until a block is mined."] },
  { id: "b-keys", lab: "blockchain", title: "Keys & Signatures", difficulty: "ADVANCED", xp: 120, requires: ["b-tamper"], unlocks: "wallet",
    objective: "Sign a message with a private key, verify it, then prove a tampered message fails.",
    instructions: ["Generate a wallet (real ECDSA P-256 keys, in your browser).", "Sign a message and verify it.", "Change one character and verify again."],
    hints: ["You share the public key / address. Never the private key."] },

  // FULL-STACK
  { id: "f-website", lab: "fullstack", title: "Build Your First Website", difficulty: "BEGINNER", xp: 60, unlocks: "html-kit",
    objective: "Make a page with a heading, a paragraph, a button and your own background colour.",
    instructions: ["Edit the HTML and CSS — the preview updates live.", "All four checks must turn green."],
    hints: ["<h1>Hi</h1> is a heading.", "body { background: #123; } sets a background."] },
  { id: "f-fixjs", lab: "fullstack", title: "Fix the Broken JavaScript", difficulty: "BEGINNER", xp: 70, requires: ["f-website"],
    objective: "Make all four unit tests pass.",
    instructions: ["Read the failing test output.", "Fix the bugs in the code and run the tests again."],
    hints: ["Arrays are indexed from 0 to length - 1.", "% 2 === 0 means even."] },
  { id: "f-api", lab: "fullstack", title: "Create a REST API", difficulty: "INTERMEDIATE", xp: 100, requires: ["f-fixjs"], unlocks: "api-forge",
    objective: "Implement the missing endpoints so all API tests pass.",
    instructions: ["The frontend sends HTTP requests; your handlers answer.", "Implement GET /api/members/:id and POST /api/members.", "Use the request tester to watch frontend ↔ backend traffic."],
    hints: ["req.params.id is a string — convert with Number().", "Return 404 when nothing matches.", "POST should respond with status 201."] },
  { id: "f-db", lab: "fullstack", title: "Connect a Database", difficulty: "INTERMEDIATE", xp: 100, requires: ["f-fixjs"],
    objective: "Write SQL queries that answer three questions about the club database.",
    instructions: ["Run SELECT queries against the members table.", "Supported: SELECT, WHERE (AND), ORDER BY, LIMIT, COUNT(*)."],
    hints: ["SELECT name FROM members WHERE track = 'robotics'", "ORDER BY xp DESC LIMIT 1"] },

  // ROBOTICS
  { id: "r-circuit", lab: "robotics", title: "Blink an LED", difficulty: "BEGINNER", xp: 60, unlocks: "soldering-iron",
    objective: "Wire an LED to an Arduino safely and run the blink sketch.",
    instructions: ["Click a pin, then another pin, to place a wire.", "Pin 13 → resistor → LED (+) … LED (−) → GND.", "Upload the sketch."],
    hints: ["Without a resistor the LED burns out.", "LEDs only work one way round: + (anode) toward the pin."] },
  { id: "r-maze1", lab: "robotics", title: "Rover: First Steps", difficulty: "BEGINNER", xp: 60, unlocks: "rover-firmware",
    objective: "Program the rover to reach the goal.",
    instructions: ["Write commands like robot.forward(2), robot.turnRight().", "Press Run."], hints: ["The rover starts facing right (east)."] },
  { id: "r-sensor", lab: "robotics", title: "Ultrasonic Sensor", difficulty: "INTERMEDIATE", xp: 70, requires: ["r-circuit"],
    objective: "Calculate the distance to an obstacle from an echo time.",
    instructions: ["Move the obstacle and watch the echo pulse.", "distance = (time × speed of sound) ÷ 2.", "Answer the question in centimetres."],
    hints: ["Speed of sound ≈ 343 m/s = 0.0343 cm/µs.", "Divide by 2 — the sound goes there AND back."] },
  { id: "r-maze2", lab: "robotics", title: "Rover: The Long Way", difficulty: "INTERMEDIATE", xp: 90, requires: ["r-maze1"],
    objective: "Navigate a twisting maze.", instructions: ["Plan the route, then code it."], hints: ["Count squares carefully before each turn."] },
  { id: "r-maze3", lab: "robotics", title: "Rover: Efficient Code", difficulty: "ADVANCED", xp: 130, requires: ["r-maze2"],
    objective: "Solve the spiral maze in 6 lines of code or fewer.",
    instructions: ["Use repeat(n) { … } to loop.", "Lines with only braces or comments don't count."],
    hints: ["Look for a pattern that repeats.", "repeat(n) { … } runs the lines inside n times — and loops can contain turns."] },

  // GAME DEV
  { id: "g-play", lab: "gamedev", title: "Player One", difficulty: "BEGINNER", xp: 40, unlocks: "game-engine",
    objective: "Score 10 points in Neon Runner.", instructions: ["Space / ↑ / tap to jump.", "Dodge the obstacles."], hints: ["Jump a little early."] },
  { id: "g-moon", lab: "gamedev", title: "Moon Physics", difficulty: "INTERMEDIATE", xp: 80, requires: ["g-play"],
    objective: "Set gravity to 40% or less, then score 15.",
    instructions: ["Use the physics panel to change gravity.", "Lower gravity = floatier jumps. You may need to adjust jump power too."],
    hints: ["Lower jump power so you come down in time."] },
  { id: "g-speed", lab: "gamedev", title: "Speedrunner", difficulty: "ADVANCED", xp: 110, requires: ["g-moon"],
    objective: "Set game speed to 1.8× or more and score 20.",
    instructions: ["Faster speed means less reaction time.", "Tune jump power and gravity to make it playable."],
    hints: ["Higher gravity + higher jump power = snappier jumps."] },

  // AI
  { id: "a-perceptron", lab: "ai", title: "Train a Neuron", difficulty: "BEGINNER", xp: 60, unlocks: "neural-core",
    objective: "Train a perceptron to 100% accuracy.",
    instructions: ["Each dot is a data point. Click empty space to add one (pick the colour first); click a dot to delete it.", "Press Train and watch the decision boundary learn."],
    hints: ["Stuck below 100%? One red dot is sitting inside the blue cluster — a straight line can never separate it.", "Delete the mislabeled dot, then train again."] },
  { id: "a-lm", lab: "ai", title: "Mini Language Model", difficulty: "INTERMEDIATE", xp: 80, requires: ["a-perceptron"],
    objective: "Generate text at low and high temperature and compare.",
    instructions: ["The model learned word-to-word probabilities from a small text.", "Generate once with temperature ≤ 0.3 and once with ≥ 1.5."],
    hints: ["Low temperature = predictable. High = creative / chaotic."] },
  { id: "a-agent", lab: "ai", title: "Design an AI Agent", difficulty: "ADVANCED", xp: 120, requires: ["a-lm"],
    objective: "Chain tools into a plan the agent can execute end to end.",
    instructions: ["An agent loops: think → pick a tool → observe the result.", "Add tools in an order where each tool has the input it needs.", "Run the agent."],
    hints: ["You can't count members before you've read them.", "Some tools are distractions."] },
];
export const missionById = (id: string) => MISSIONS.find((m) => m.id === id);
export const missionsFor = (lab: LabId) => MISSIONS.filter((m) => m.lab === lab);

/* ------------------------------------------------------------------- tools */
export const TOOLS: Record<string, { name: string; desc: string }> = {
  "cipher-wheel": { name: "Cipher Wheel", desc: "Classic substitution cipher toolkit." },
  "packet-sniffer": { name: "Packet Sniffer", desc: "Reads unencrypted traffic in the training network." },
  "firewall-kit": { name: "Firewall Kit", desc: "Rule engine for locking down hosts." },
  "mining-rig": { name: "Mining Rig", desc: "Proof-of-work hasher." },
  wallet: { name: "Crypto Wallet", desc: "ECDSA keypair + address." },
  "html-kit": { name: "HTML Kit", desc: "Scaffolds web pages." },
  "api-forge": { name: "API Forge", desc: "REST endpoint generator." },
  "soldering-iron": { name: "Soldering Iron", desc: "Joins hardware for real." },
  "rover-firmware": { name: "Rover Firmware", desc: "Motor control routines." },
  "game-engine": { name: "Game Engine", desc: "A game loop that runs at 60fps." },
  "neural-core": { name: "Neural Core", desc: "Trainable weights and biases." },
  "ssh-keys": { name: "SSH Keys", desc: "Access to the training box." },
};

/* ------------------------------------------------------------------- ranks */
export const RANKS = [
  { level: 1, title: "SCRIPT KIDDIE", xp: 0 },
  { level: 2, title: "TERMINAL EXPLORER", xp: 100 },
  { level: 3, title: "CODE RUNNER", xp: 250 },
  { level: 4, title: "SYSTEM BUILDER", xp: 500 },
  { level: 5, title: "SECURITY RESEARCHER", xp: 850 },
  { level: 6, title: "WEB3 DEVELOPER", xp: 1300 },
  { level: 7, title: "CYBER ARCHITECT", xp: 1850 },
  { level: 8, title: "TECH INNOVATOR", xp: 2500 },
];
export function rankFor(xp: number) {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1].xp) i++;
  const cur = RANKS[i], next = RANKS[i + 1];
  const pct = next ? (xp - cur.xp) / (next.xp - cur.xp) : 1;
  return { ...cur, next, pct: Math.max(0, Math.min(1, pct)) };
}

/* ------------------------------------------------------------ achievements */
export const ACHIEVEMENTS: Record<string, { title: string; desc: string; icon: string }> = {
  "first-command": { title: "Hello, World", desc: "Ran your first command.", icon: ">_" },
  "first-mission": { title: "First Blood", desc: "Completed your first mission.", icon: "★" },
  "clear-terminal": { title: "Terminal Master", desc: "Cleared every Terminal mission.", icon: "TTY" },
  "clear-hacking": { title: "Ghost in the Wires", desc: "Cleared the Cybersecurity Lab.", icon: "SEC" },
  "clear-blockchain": { title: "Chain Reaction", desc: "Cleared the Blockchain Lab.", icon: "₿" },
  "clear-fullstack": { title: "Full-Stack Wizard", desc: "Cleared the Full-Stack Lab.", icon: "</>" },
  "clear-robotics": { title: "Robot Whisperer", desc: "Cleared the Robotics Lab.", icon: "HW" },
  "clear-gamedev": { title: "Game Maker", desc: "Cleared the Game Dev Lab.", icon: "▶" },
  "clear-ai": { title: "Mind Builder", desc: "Cleared the AI Lab.", icon: "AI" },
  polymath: { title: "Polymath", desc: "Completed a mission in all six labs.", icon: "∞" },
  explorer: { title: "Explorer", desc: "Visited all six labs.", icon: "⌖" },
  "ctf-first": { title: "Flag Hunter", desc: "Captured your first CTF flag.", icon: "⚑" },
  "ctf-all": { title: "CTF Champion", desc: "Captured every flag.", icon: "♛" },
  "streak-3": { title: "On Fire", desc: "Played 3 days in a row.", icon: "🔥" },
  "night-owl": { title: "Night Owl", desc: "Completed a mission between midnight and 5 AM.", icon: "☾" },
  informed: { title: "Informed Voter", desc: "Read Vansh's plan for the club.", icon: "✓" },
  daily: { title: "Daily Driver", desc: "Solved a daily challenge.", icon: "◷" },
  builder: { title: "Builder", desc: "Built 3 things with the build command.", icon: "⚒" },
};
export const ACHIEVEMENT_XP = 25;

/* -------------------------------------------------------------- CTF flags */
// Only SHA-256 hashes live here, so reading the source doesn't hand you the flags.
export const FLAGS = [
  { id: "breach", hash: "869df5dd05f53df0ee71712440a3470b19f5103315dfe39dfe0337c10e7123af", where: "Terminal — the training box", xp: 50 },
  { id: "hidden", hash: "186f83503a9640c030ac10b8110937b5c968ff3799aadf70efa2530d81dd0e8d", where: "Terminal — some files are hidden", xp: 50 },
  { id: "dns", hash: "da17878dae3cd07e65813792a2f13e5115d94276705c2d67119bd84b6a6730f9", where: "Cybersecurity Lab — not every packet is HTTP", xp: 50 },
  { id: "genesis", hash: "67377af731ce46b6a0fcf3e9185a1b19c8b8951637d73df3bc0ab461f9dc3f78", where: "Blockchain Lab — read the genesis block carefully", xp: 50 },
  { id: "source", hash: "ef4bdad9b00bad15f9b250dc1be34ed2162b864491572b67073f45eaf4108a32", where: "Full-Stack Lab — view source", xp: 50 },
];

/* ---------------------------------------------------------- daily puzzles */
export const DAILY = [
  { q: "Decode this binary to ASCII: 01000010 01010101 01001001 01001100 01000100", a: "BUILD", hint: "8 bits per letter. 01000010 = 66 = 'B'." },
  { q: "Decode Base64: SEFDSw==", a: "HACK", hint: "Base64 turns 3 bytes into 4 characters." },
  { q: "ROT13 decode: EBOBG", a: "ROBOT", hint: "Shift each letter 13 places." },
  { q: "Hex to ASCII: 43 4F 44 45", a: "CODE", hint: "0x41 = 'A'." },
  { q: "What's 0b1111 + 0x10 in decimal?", a: "31", hint: "15 + 16." },
  { q: "Morse: -.-. .... .- .. -.", a: "CHAIN", hint: "-.-. = C" },
  { q: "Which port does HTTPS use by default?", a: "443", hint: "HTTP is 80." },
];

/* ---------------------------------------------------- leaderboard (demo) */
export const DEMO_LEADERBOARD = [
  { name: "demo_n3onfox", xp: 2140 },
  { name: "demo_bytebandit", xp: 1720 },
  { name: "demo_rustacean", xp: 1290 },
  { name: "demo_pi_pilot", xp: 880 },
  { name: "demo_cipherkid", xp: 540 },
  { name: "demo_newbie42", xp: 120 },
];

/* ---------------------------------------------------------------- campaign */
export const CAMPAIGN = {
  name: "VANSH KHUBCHANDANI",
  position: "PRESIDENT CANDIDATE",
  club: "ADVANCED TECH / ROBOTICS CLUB",
  uni: "NIU 2026",
  slogan: "LESS THEORY. MORE BUILDING.",
  message: [
    "I don't want this club to be just another place where students attend workshops and collect certificates.",
    "I want us to build real projects, explore technologies, participate in hackathons, contribute to open source and turn our ideas into working products.",
    "Whether you're a complete beginner or an experienced developer, there should be something here for you.",
  ],
  plan: [
    "Conduct practical coding sessions where we build projects instead of just watching presentations.",
    "Help beginners learn programming from scratch and eventually build their own websites, apps and tools.",
    "Explore AI, build AI agents and experiment with different AI models.",
    "Learn ethical hacking, network security and how devices like Wi-Fi routers and CCTV systems can be secured.",
    "Experiment with Arduino, Raspberry Pi, robotics and hardware projects.",
    "Explore blockchain, smart contracts and even build our own crypto projects.",
    "Organise hackathons, coding competitions and team-based projects.",
    "Help members contribute to GitHub and build portfolios that actually help in internships.",
  ],
  closing: "I don't want people to just join the club, attend a few events and leave. I want everyone to actually build something they're proud of. That's what I'd work towards.",
  projects: [
    { name: "Maths Unplugged", url: "https://maths-unplugged.vercel.app/", desc: "An educational platform with 1,000+ users.", tag: "EdTech", accent: "#22d3ee" },
    { name: "JSVerse", url: "https://jsverse.space/", desc: "An interactive JavaScript learning platform.", tag: "Learning", accent: "#facc15" },
    { name: "VanshDev", url: "https://vanshdev.com/", desc: "My personal portfolio.", tag: "Portfolio", accent: "#a855f7" },
    { name: "GitHub", url: "https://github.com/Vanshdev21", desc: "AI applications, AI agents and Web3 / Solidity projects.", tag: "Open Source", accent: "#4ade80" },
  ],
};
