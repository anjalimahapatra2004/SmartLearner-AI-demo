import { AudioLines } from "lucide-react";
import { useEffect, useRef } from "react";
import { STUDENT_BY_NAME } from "../data/students";

const stamp = (ts, start) => {
  const s = Math.max(0, Math.floor((ts - start) / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export default function Transcript({ messages, start }) {
  const endRef = useRef(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <section className="card flex min-h-0 flex-col p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-3 font-bold">
          <span className="rounded-xl bg-violet-100 p-2 text-violet-600">
            <AudioLines className="h-5 w-5" />
          </span>
          Live Transcript
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-600">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Live
        </span>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-2">
        {messages.length === 0 && (
          <p className="pt-6 text-center text-sm text-slate-400">The conversation will appear here...</p>
        )}
        {messages.map((m) => {
          const student = STUDENT_BY_NAME[m.speaker];
          const isTrainer = m.speaker === "Trainer";
          const isMission = m.speaker === "Mission Control";
          return (
            <div key={m.id} className="flex gap-3">
              {student?.img ? (
                <img src={student.img} alt={m.speaker} className="h-9 w-9 shrink-0 rounded-full object-cover object-top" />
              ) : (
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg ${
                    isTrainer ? "bg-violet-500 font-bold text-white" : isMission ? "bg-amber-100" : "bg-violet-100"
                  }`}
                >
                  {isTrainer ? "T" : isMission ? "🎯" : student?.emoji}
                </div>
              )}
              <div>
                <div className="text-sm">
                  <span className="font-bold">{isTrainer ? "You (Trainer)" : m.speaker}</span>
                  {student && <span className="ml-1 text-xs font-medium text-violet-500">· {student.role}</span>}
                  <span className="ml-2 text-xs text-slate-400">{stamp(m.ts, start)}</span>
                </div>
                <p className={`text-sm leading-snug ${isMission ? "font-medium text-amber-700" : "text-slate-700"}`}>
                  {m.text}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
    </section>
  );
}
