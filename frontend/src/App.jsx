import { useCallback, useEffect, useRef, useState } from "react";
import FeedbackInsights from "./components/FeedbackInsights";
import MicButton from "./components/MicButton";
import SessionProgress from "./components/SessionProgress";
import Sidebar from "./components/Sidebar";
import StudentPanel from "./components/StudentPanel";
import TopBar from "./components/TopBar";
import Transcript from "./components/Transcript";
import VisualPanel from "./components/VisualPanel";
import useSocket from "./hooks/useSocket";
import useSpeech from "./hooks/useSpeech";
import useTTS from "./hooks/useTTS";

const WS_URL = import.meta.env.VITE_WS_URL || "ws://localhost:8000/ws";
let idCounter = 0;

export default function App() {
  const [messages, setMessages] = useState([]);
  const [visual, setVisual] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [thinking, setThinking] = useState([]);
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(Date.now());
  const { enqueue, cancel, current } = useTTS();

  useEffect(() => {
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - startRef.current) / 1000)), 1000);
    return () => clearInterval(t);
  }, []);

  const addMessage = useCallback((speaker, text) => {
    setMessages((m) => [...m, { id: ++idCounter, speaker, text, ts: Date.now() }]);
  }, []);

  const handleEvent = useCallback(
    (ev) => {
      switch (ev.type) {
        case "message":
          if (ev.speaker === "Trainer" || ev.speaker === "Mission Control") {
            addMessage(ev.speaker, ev.text);
            if (ev.visual) setVisual(ev.visual);
          } else {
            setThinking((t) => t.filter((n) => n !== ev.speaker));
            // transcript line, caption and whiteboard update exactly when that student starts speaking
            enqueue({ speaker: ev.speaker, text: ev.text }, () => {
              addMessage(ev.speaker, ev.text);
              if (ev.visual) setVisual(ev.visual);
            });
          }
          break;
        case "next_speakers":
          setThinking(ev.speakers);
          break;
        case "turn_done":
          setThinking([]);
          break;
        case "feedback":
          setFeedback(ev.data);
          break;
        case "error":
          addMessage("Mission Control", ev.message);
          setThinking([]);
          break;
        default:
      }
    },
    [addMessage, enqueue]
  );

  const { status, send } = useSocket(WS_URL, handleEvent);

  const sendTrainer = useCallback(
    (text) => {
      cancel(); // trainer interrupts whoever is talking
      send({ type: "trainer_message", text });
    },
    [cancel, send]
  );

  const startMission = useCallback(() => {
    cancel();
    send({ type: "start_mission" });
  }, [cancel, send]);

  const speech = useSpeech(sendTrainer);

  const toggleMic = () => {
    if (speech.listening) speech.stop();
    else {
      cancel(); // avoid the mic hearing the speakers
      speech.start();
    }
  };

  const endSession = () => {
    cancel();
    send({ type: "end_session" });
  };

  const trainerTurns = messages.filter((m) => m.speaker === "Trainer" || m.speaker === "Mission Control").length;

  return (
    <div className="flex h-full min-w-[1100px] overflow-auto">
      <Sidebar />

      <main className="flex min-w-0 flex-1 flex-col gap-4 p-5">
        <TopBar status={status} elapsed={elapsed} />

        <div className="grid min-h-0 flex-1 grid-cols-[minmax(320px,0.95fr)_minmax(0,1.5fr)_minmax(300px,0.95fr)] grid-rows-[minmax(0,1fr)_270px] gap-4">
          <StudentPanel speakingName={current?.speaker} thinkingNames={thinking} />
          <VisualPanel
            visual={visual}
            caption={current}
            onStartMission={startMission}
            canStart={status === "connected"}
          />
          <Transcript messages={messages} start={startRef.current} />

          <SessionProgress trainerTurns={trainerTurns} finished={Boolean(feedback)} />
          <MicButton
            listening={speech.listening}
            interim={speech.interim}
            supported={speech.supported}
            onToggle={toggleMic}
            onSend={sendTrainer}
            disabled={status !== "connected"}
          />
          <FeedbackInsights feedback={feedback} onEnd={endSession} canEnd={trainerTurns > 0 && status === "connected"} />
        </div>
      </main>
    </div>
  );
}
