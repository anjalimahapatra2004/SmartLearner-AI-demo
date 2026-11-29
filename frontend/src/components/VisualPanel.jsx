import { Maximize2, Presentation, Target, Video } from "lucide-react";
import { useRef } from "react";

export default function VisualPanel({ visual, caption, onStartMission, canStart }) {
  const ref = useRef(null);

  return (
    <section ref={ref} className="relative min-h-0 overflow-hidden rounded-3xl bg-white shadow-lg">
      <div className="absolute left-4 top-4 z-10 flex items-center gap-2 rounded-xl bg-violet-600 px-3 py-2 text-sm font-semibold text-white shadow">
        <Video className="h-4 w-4" /> Trainer View
      </div>
      <button
        onClick={() => ref.current?.requestFullscreen?.()}
        className="absolute right-4 top-4 z-10 rounded-lg bg-black/20 p-2 text-white hover:bg-black/40"
        title="Fullscreen"
      >
        <Maximize2 className="h-4 w-4" />
      </button>

      {visual ? (
        <iframe title="Whiteboard" srcDoc={visual} sandbox="" className="h-full w-full bg-white pb-24 pt-14" />
      ) : (
        <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-violet-100 via-white to-fuchsia-50 px-10 text-center">
          <Presentation className="mb-4 h-16 w-16 text-violet-400" />
          <h2 className="text-2xl font-extrabold">Welcome to your live session</h2>
          <p className="mt-2 max-w-md text-slate-500">
            Start with a mission, or type a topic. Try{" "}
            <span className="font-semibold text-violet-600">"Today we will learn the confusion matrix"</span>,{" "}
            <span className="font-semibold text-violet-600">"Neha, show the matrix"</span> or{" "}
            <span className="font-semibold text-violet-600">"Amit, run a demo"</span>.
          </p>
          <button
            onClick={onStartMission}
            disabled={!canStart}
            className="mt-6 flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-3 font-bold text-white shadow-lg transition hover:scale-105 disabled:opacity-50"
          >
            <Target className="h-5 w-5" /> Start Mission: Fraud Detection
          </button>
        </div>
      )}

      {caption && (
        <div className="absolute inset-x-6 bottom-6 z-10 rounded-2xl bg-black/70 px-5 py-3 text-center text-white backdrop-blur">
          <div className="mb-1 text-xs font-bold uppercase tracking-wide text-emerald-300">{caption.speaker}</div>
          <div className="text-[15px] leading-snug">{caption.text}</div>
        </div>
      )}
    </section>
  );
}
