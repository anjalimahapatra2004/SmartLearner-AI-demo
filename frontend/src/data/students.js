// Drop PNG/JPG avatars into src/assets/avatars named anjali.png, rohan.png ... and they are used automatically.
const images = import.meta.glob("../assets/avatars/*.{png,jpg,jpeg,webp}", {
  eager: true,
  import: "default",
});

const imgFor = (name) => {
  const n = name.toLowerCase();
  return (
    images[`../assets/avatars/${n}.png`] ||
    images[`../assets/avatars/${n}.jpg`] ||
    images[`../assets/avatars/${n}.jpeg`] ||
    images[`../assets/avatars/${n}.webp`] ||
    null
  );
};

// gender picks a browser voice; pitch/rate make each student sound different.
export const STUDENTS = [
  { name: "Anjali", role: "Peer Synthesizer", emoji: "👩", gradient: "from-purple-300 to-purple-100", gender: "female", pitch: 1.25, rate: 1.0, voiceIndex: 0 },
  { name: "Rohan", role: "Skeptical Engineer", emoji: "👨‍💻", gradient: "from-slate-300 to-slate-100", gender: "male", pitch: 0.9, rate: 1.02, voiceIndex: 0 },
  { name: "Priya", role: "Mission Strategist", emoji: "👩‍🎨", gradient: "from-pink-300 to-pink-100", gender: "female", pitch: 1.05, rate: 0.95, voiceIndex: 1 },
  { name: "Amit", role: "Hands-on Builder", emoji: "🧑‍🔧", gradient: "from-emerald-300 to-emerald-100", gender: "male", pitch: 1.1, rate: 1.05, voiceIndex: 1 },
  { name: "Neha", role: "Metrics Analyst", emoji: "👩‍🏫", gradient: "from-amber-300 to-amber-100", gender: "female", pitch: 0.85, rate: 1.0, voiceIndex: 2 },
].map((s) => ({ ...s, img: imgFor(s.name) }));

export const STUDENT_BY_NAME = Object.fromEntries(STUDENTS.map((s) => [s.name, s]));

export const STAGES = [
  "Introduction & Icebreaker",
  "Concept Discussion",
  "Real-life Examples",
  "Final Feedback",
];
