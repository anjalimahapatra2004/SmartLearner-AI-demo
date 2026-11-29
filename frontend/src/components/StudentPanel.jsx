import { Users } from "lucide-react";
import { STUDENTS } from "../data/students";
import StudentTile from "./StudentTile";

export default function StudentPanel({ speakingName, thinkingNames }) {
  return (
    <section className="card flex min-h-0 flex-col p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3 font-bold">
          <span className="rounded-xl bg-violet-100 p-2 text-violet-600">
            <Users className="h-5 w-5" />
          </span>
          AI Student Panel
        </div>
        <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-slate-600">
          {STUDENTS.length} Participants
        </span>
      </div>

      <div className="grid flex-1 grid-cols-6 content-start gap-3">
        {STUDENTS.map((s, i) => (
          <div key={s.name} className={`col-span-2 ${i === 3 ? "col-start-2" : ""}`}>
            <StudentTile
              student={s}
              speaking={speakingName === s.name}
              thinking={thinkingNames.includes(s.name)}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
