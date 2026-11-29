import { Mic, Send, Square } from "lucide-react";
import { useState } from "react";

const BARS = Array.from({ length: 11 });

function Wave({ active }) {
  return (
    <div className="flex h-14 items-center gap-1">
      {BARS.map((_, i) => (
        <span
          key={i}
          className={`wave-bar ${active ? "active" : ""}`}
          style={{ animationDelay: `${(i % 6) * 0.12}s`, height: `${20 + ((i * 17) % 34)}px` }}
        />
      ))}
    </div>
  );
}

export default function MicButton({ listening, interim, supported, onToggle, onSend, disabled }) {
  const [text, setText] = useState("");

  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  };

  return (
    <section className="flex min-h-0 flex-col items-center justify-center gap-2">
      <div className="flex items-center gap-6">
        <Wave active={listening} />
        <button
          onClick={onToggle}
          disabled={!supported || disabled}
          title={supported ? "Tap to speak" : "Speech recognition not supported, use Chrome or Edge"}
          className={`flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-b from-violet-500 to-violet-700 text-white shadow-xl transition hover:scale-105 disabled:opacity-50 ${
            listening ? "mic-live" : ""
          }`}
        >
          {listening ? <Square className="h-9 w-9 fill-white" /> : <Mic className="h-10 w-10" />}
        </button>
        <Wave active={listening} />
      </div>

      <div className="text-center">
        <div className="font-bold">{listening ? "Listening..." : "Tap to Speak"}</div>
        <div className="flex items-center justify-center gap-2 text-xs text-slate-600">
          <span className={`h-2 w-2 rounded-full ${listening ? "bg-emerald-500" : "bg-slate-300"}`} />
          {supported ? `Microphone is ${listening ? "ON" : "OFF"}` : "Mic not supported here, use the text box"}
        </div>
        {interim && <div className="mt-1 max-w-sm truncate text-xs italic text-violet-600">"{interim}"</div>}
      </div>

      <form onSubmit={submit} className="flex w-full max-w-md items-center gap-2 rounded-full bg-white/80 px-4 py-1.5 shadow-sm">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Or type your message to the class..."
          className="flex-1 bg-transparent py-1.5 text-sm outline-none"
        />
        <button type="submit" disabled={disabled} className="rounded-full bg-violet-600 p-2 text-white hover:bg-violet-700 disabled:opacity-50">
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
