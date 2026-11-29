import { AudioLines } from "lucide-react";

export default function StudentTile({ student, speaking, thinking }) {
  return (
    <div
      className={`relative flex flex-col overflow-hidden rounded-2xl border bg-white/70 transition-all duration-300 ${
        speaking
          ? "scale-[1.04] border-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.5),0_10px_25px_rgba(16,185,129,0.25)]"
          : "border-white shadow-sm"
      }`}
    >
      <div className={`flex h-36 items-center justify-center overflow-hidden bg-gradient-to-b ${student.gradient}`}>
        {student.img ? (
          <img
            src={student.img}
            alt={student.name}
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <span className="text-5xl">{student.emoji}</span>
        )}
      </div>

      {speaking && (
        <span className="absolute right-2 top-2 rounded-full bg-white p-1 text-emerald-500 shadow">
          <AudioLines className="h-4 w-4" />
        </span>
      )}

      <div className="px-3 py-2">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              speaking ? "bg-emerald-500" : thinking ? "animate-pulse bg-amber-400" : "bg-emerald-300"
            }`}
          />
          {student.name}
        </div>
        <div className="truncate text-[11px] text-slate-500">
          {speaking ? "Speaking..." : thinking ? "Thinking..." : student.role}
        </div>
      </div>
    </div>
  );
}