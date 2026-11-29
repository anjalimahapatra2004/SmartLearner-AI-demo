import { BarChart3, HelpCircle, Home, Settings, Sparkles } from "lucide-react";

const ITEMS = [
  { label: "Live Session", icon: Home, active: true },
  { label: "Analytics", icon: BarChart3 },
  { label: "Settings", icon: Settings },
  { label: "Help", icon: HelpCircle },
];

export default function Sidebar() {
  return (
    <aside className="flex w-[220px] shrink-0 flex-col justify-between bg-white/50 p-5">
      <div>
        <Sparkles className="mb-3 h-10 w-10 fill-violet-500 text-violet-500" />
        <h1 className="text-2xl font-extrabold leading-tight">SmartLearner AI</h1>
        <p className="mt-1 text-sm text-slate-500">Collaborative Agentic Training</p>

        <nav className="mt-8 space-y-2">
          {ITEMS.map(({ label, icon: Icon, active }) => (
            <div
              key={label}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                active ? "bg-violet-600 text-white shadow-md" : "text-slate-600 hover:bg-violet-100"
              }`}
            >
              <Icon className="h-5 w-5" />
              {label}
            </div>
          ))}
        </nav>
      </div>

      <div className="card flex h-32 flex-col items-center justify-center text-center text-xs font-medium text-slate-600">
        <Sparkles className="mb-2 h-5 w-5 text-violet-500" />
        Learn • Practice • Improve
      </div>
    </aside>
  );
}
