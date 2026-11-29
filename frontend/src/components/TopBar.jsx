import { Bell } from "lucide-react";

const fmt = (s) => {
  const h = String(Math.floor(s / 3600)).padStart(2, "0");
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const sec = String(s % 60).padStart(2, "0");
  return `${h}:${m}:${sec}`;
};

const STATUS = {
  connected: { dot: "bg-emerald-500", label: "Live Session" },
  connecting: { dot: "bg-amber-400", label: "Connecting..." },
  disconnected: { dot: "bg-red-500", label: "Server offline, retrying..." },
};

export default function TopBar({ status, elapsed }) {
  const s = STATUS[status] || STATUS.connecting;
  return (
    <header className="flex items-center justify-between">
      <div className="flex items-center gap-3 rounded-full bg-white/70 px-5 py-3 text-sm font-semibold shadow-sm">
        <span className={`h-3 w-3 rounded-full ${s.dot}`} />
        {s.label}
        {status === "connected" && <span className="text-slate-500">• {fmt(elapsed)}</span>}
      </div>
      <div className="flex items-center gap-4">
        <Bell className="h-5 w-5 text-slate-600" />
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-500 font-bold text-white">
          T
        </div>
      </div>
    </header>
  );
}
