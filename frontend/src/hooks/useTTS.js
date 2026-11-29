import { useCallback, useEffect, useRef, useState } from "react";
import { STUDENT_BY_NAME } from "../data/students";

const FEMALE = /female|zira|samantha|susan|hazel|aria|jenny|heera|swara|neerja|google uk english female|google us english/i;
const MALE = /\bmale\b|david|mark|george|ravi|guy|prabhat|madhur|google uk english male/i;

function pickVoice(voices, cfg) {
  const english = voices.filter((v) => v.lang?.toLowerCase().startsWith("en"));
  const pool = english.length ? english : voices;
  const matched = pool.filter((v) => (cfg.gender === "female" ? FEMALE : MALE).test(v.name));
  const list = matched.length ? matched : pool;
  return list[(cfg.voiceIndex || 0) % Math.max(list.length, 1)];
}

// Speaks one student at a time.  enqueue({speaker, text}, onStart)
export default function useTTS() {
  const queue = useRef([]);
  const busy = useRef(false);
  const voices = useRef([]);
  const [current, setCurrent] = useState(null);

  useEffect(() => {
    const synth = window.speechSynthesis;
    const load = () => (voices.current = synth.getVoices());
    load();
    synth.addEventListener("voiceschanged", load);
    return () => synth.removeEventListener("voiceschanged", load);
  }, []);

  const next = useCallback(() => {
    if (busy.current) return;
    const item = queue.current.shift();
    if (!item) {
      setCurrent(null);
      return;
    }
    busy.current = true;
    setCurrent({ speaker: item.speaker, text: item.text });
    item.onStart?.();

    const cfg = STUDENT_BY_NAME[item.speaker] || { gender: "female", pitch: 1, rate: 1 };
    const u = new SpeechSynthesisUtterance(item.text);
    const voice = pickVoice(voices.current, cfg);
    if (voice) u.voice = voice;
    u.pitch = cfg.pitch;
    u.rate = cfg.rate;
    const done = () => {
      busy.current = false;
      next();
    };
    u.onend = done;
    u.onerror = done;
    window.speechSynthesis.speak(u);
  }, []);

  const enqueue = useCallback(
    (item, onStart) => {
      queue.current.push({ ...item, onStart });
      next();
    },
    [next]
  );

  const cancel = useCallback(() => {
    queue.current = [];
    busy.current = false;
    window.speechSynthesis.cancel();
    setCurrent(null);
  }, []);

  return { enqueue, cancel, current };
}
