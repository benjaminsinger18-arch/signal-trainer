// Overall rank in signal language, one band per 10 points (index = tens digit; 100 joins 90-99).
// Bands line up with the letters: 90s = A, 80s = B, 70s = C, 60s = D, then F, G, H, I, J, K.
// Each band has many quips. One is picked from the profile and target, so the same profile and
// target always get the same quip (a reload never changes it), and a new target or edit can.
export const QUIP_BANDS: { rank: string; quips: string[] }[] = [
  {
    rank: "No service", // 0-9
    quips: [
      "Might as well be on Mars.",
      "Stuck in airplane mode.",
      "The tower packed up and left.",
      "Even the SOS button gave up.",
      "Buried under ten feet of rock.",
      "The satellite lost your address.",
      "Your antenna snapped off.",
      "Searching. Searching. Searching.",
      "No bars. Not even a dot.",
      "Wi-Fi left the hemisphere.",
      "Dead battery would be an upgrade.",
      "Static has stopped answering too.",
    ],
  },
  {
    rank: "Dial-up", // 10-19
    quips: [
      "Hear that screech? Recruiters do too.",
      "A carrier pigeon has more bandwidth.",
      "Someone picked up the landline.",
      "One image. Loading since 1998.",
      "The modem is still handshaking.",
      "You've got mail. From last week.",
      "Page timed out before it began.",
      "Try holding it out the window.",
      "Connected at 14.4k. Barely.",
      "The buffering wheel needs a nap.",
      "Roaming outside every service area.",
      "Your call will drop. Any second.",
    ],
  },
  {
    rank: "Searching", // 20-29
    quips: [
      "You're not camping. No excuse.",
      "Stuck in the tunnel.",
      "The elevator swallowed it.",
      "Roaming, and not the fun kind.",
      "A single bar, flickering.",
      "Dial-up would be faster.",
      "Connection timed out. Again.",
      "Wandering for a hotspot.",
      "Static where the words should be.",
      "Signal comes and goes. Mostly goes.",
      "The router blinked twice and quit.",
      "Hold still. No, still nothing.",
    ],
  },
  {
    rank: "SOS only", // 30-39
    quips: [
      "Good enough to call for help.",
      "Emergency calls only.",
      "The message failed to send.",
      "Dropped mid-sentence.",
      "Behind three concrete walls.",
      "One bar, blinking on and off.",
      "Static drowns out the good parts.",
      "Enough signal to panic, not to talk.",
      "Your text is still sending.",
      "Reception found. Then lost.",
      "Basement-level coverage.",
      "Fine for 911. Not for hiring.",
    ],
  },
  {
    rank: "One bar", // 40-49
    quips: [
      "Texts go through. Eventually.",
      "One bar, clinging for dear life.",
      "Pages load line by line.",
      "Walk outside to hit send.",
      "The call cuts out every third word.",
      "Images? Maybe tomorrow.",
      "Emails crawl through the static.",
      "Hold the phone up. Higher.",
      "It connects if nobody moves.",
      "Search results took a coffee break.",
      "A lone bar wavering in the corner.",
      "Working, technically.",
    ],
  },
  {
    rank: "Buffering", // 50-59
    quips: [
      "Spinning wheel. Nobody waits for that.",
      "Stuck at 50% loaded.",
      "Half the images never show up.",
      "Streaming in potato quality.",
      "The progress bar is thinking.",
      "Video pauses at the best part.",
      "Loading one pixel at a time.",
      "Feed won't refresh.",
      "Frozen on the loading circle.",
      "Almost there. Still almost.",
      "Drops right before the finish.",
      "Fine for text. Not for video.",
    ],
  },
  {
    rank: "Two bars", // 60-69
    quips: [
      "Works if you stand by the window.",
      "Find the sweet spot by the door.",
      "Connects on the second try.",
      "Dips every time you take the elevator.",
      "Two bars beat none.",
      "Audio stutters, but you get the gist.",
      "Pages load after a polite pause.",
      "Holds steady outdoors.",
      "Texts land a beat late.",
      "Good on the balcony.",
      "Streams, with the odd pause.",
      "Signal holds. For now.",
    ],
  },
  {
    rank: "Steady 4G", // 70-79
    quips: [
      "Loads fine. Nobody's impressed yet.",
      "Solid 4G. Gets the job done.",
      "Four steady bars in the office.",
      "No buffering. No wow either.",
      "Reliable. Not memorable.",
      "Clean connection, ordinary speed.",
      "Pages load. Nobody notices.",
      "Holds up in a crowd.",
      "Never drops. Never dazzles.",
      "Fine on the train.",
      "Good signal, standard plan.",
      "Works everywhere you'd expect.",
    ],
  },
  {
    rank: "Getting strong", // 80-89
    quips: [
      "One more bar and you're streaming.",
      "HD without a stutter.",
      "The 5G icon just appeared.",
      "Crisp calls in every room.",
      "Pages snap open.",
      "Out of the dead zone for good.",
      "Downloads finish before you look.",
      "Bars standing tall.",
      "Uploads before you blink.",
      "Almost full bars.",
      "No buffering in sight.",
      "Strong, with room for one more bar.",
    ],
  },
  {
    rank: "High signal", // 90-100
    quips: [
      "Full bars, even in the elevator.",
      "5G in the subway.",
      "Gigabit, and it shows.",
      "Zero latency.",
      "Every call connects first ring.",
      "Fiber speed, no cable.",
      "Full bars in a dead zone.",
      "Direct line to the tower.",
      "Maximum signal.",
      "Not a single dropped packet.",
      "Streams 4K in a tunnel.",
      "Bars for days.",
    ],
  },
];

function band(score: number) {
  const s = Math.max(0, Math.min(100, Math.round(score)));
  return QUIP_BANDS[Math.min(9, Math.floor(s / 10))];
}

// Small stable hash, so the pick only changes when the profile or target does.
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function quipFor(score: number, seed = ""): string {
  const q = band(score).quips;
  return q[hash(seed) % q.length];
}

export function rankFor(score: number): string {
  return band(score).rank;
}
