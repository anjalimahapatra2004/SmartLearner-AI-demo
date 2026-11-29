import { BarChart2, Check, Play } from "lucide-react";
import { STAGES } from "../data/students";

export default function SessionProgress({ trainerTurns, finished }) {
  const current = finished ? STAGES.length : Math.min(trainerTurns, STAGES.length - 1);
  const percent = finished ? 100 : Math.min(90, trainerTurns * 25);

  return (
    <section className="card flex min-h-0 flex-col p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-3 font-bold">
          <span className="rounded-xl bg-violet-100 p-2 text-violet-600">
            <BarChart2 className="h-5 w-5" />
          </span>
          Session Progress
        </div>
        <span className="text-xs font-bold text-violet-600">{percent}% Complete</span>
      </div>

      <div className="mb-4 h-2 overflow-hidden rounded-full bg-violet-100">
        <div className="h-full rounded-full bg-violet-600 transition-all duration-500" style={{ width: `${percent}%` }} />
      </div>

      <ul className="space-y-1.5">
        {STAGES.map((label, i) => {
          const done = i < current;
          const active = i === current;
          return (
            <li
              key={label}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${
                active ? "bg-violet-100 font-bold" : "font-medium"
              }`}
            >
              {done ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white">
                  <Check className="h-4 w-4" />
                </span>
              ) : active ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-600 text-white">
                  <Play className="h-3 w-3 fill-white" />
                </span>
              ) : (
                <span className="h-6 w-6 rounded-full border-2 border-slate-200" />
              )}
              {label}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
