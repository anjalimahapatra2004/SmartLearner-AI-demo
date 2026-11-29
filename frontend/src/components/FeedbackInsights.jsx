import { Lightbulb, Star } from "lucide-react";

function Ring({ label, value }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  const pct = typeof value === "number" ? Math.max(0, Math.min(100, value)) : 0;
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative h-[76px] w-[76px]">
        <svg viewBox="0 0 76 76" className="-rotate-90">
          <circle cx="38" cy="38" r={r} fill="none" stroke="#e2f5ec" strokeWidth="7" />
          <circle
            cx="38" cy="38" r={r} fill="none" stroke="#10b981" strokeWidth="7" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100}
            style={{ transition: "stroke-dashoffset 0.8s ease" }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-sm font-bold">
          {typeof value === "number" ? `${pct}%` : "--"}
        </span>
      </div>
      <span className="text-xs font-medium text-slate-600">{label}</span>
    </div>
  );
}

export default function FeedbackInsights({ feedback, onEnd, canEnd }) {
  return (
    <section className="card flex min-h-0 flex-col p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-3 font-bold">
          <Star className="h-6 w-6 fill-amber-400 text-amber-400" />
          Feedback Insights
        </div>
        <button
          onClick={onEnd}
          disabled={!canEnd}
          className="rounded-full bg-violet-600 px-3 py-1 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-40"
        >
          End session
        </button>
      </div>

      <div className="flex justify-around">
        <Ring label="Communication" value={feedback?.communication} />
        <Ring label="Confidence" value={feedback?.confidence} />
        <Ring label="Relevance" value={feedback?.relevance} />
      </div>

      <div className="mt-3 flex items-start gap-3 rounded-2xl bg-violet-100/70 p-3 text-xs">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
        <div>
          <div className="font-bold">{feedback ? "Pro Tip" : "Feedback"}</div>
          <div className="text-slate-700">
            {feedback?.tip || "Run a few turns, then click End session to get your scores."}
          </div>
        </div>
      </div>
    </section>
  );
}
