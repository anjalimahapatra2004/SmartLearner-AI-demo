import { useCallback, useEffect, useRef, useState } from "react";

const ERRORS = {
  "not-allowed": "⚠ Microphone blocked. Click the lock icon in the address bar and allow the microphone.",
  "service-not-allowed": "⚠ Microphone blocked. Click the lock icon in the address bar and allow the microphone.",
  "audio-capture": "⚠ No microphone found. Check your input device.",
  "no-speech": "⚠ Didn't hear anything. Speak a little closer to the mic.",
  network: "⚠ Speech service needs an internet connection.",
};

// Browser speech-to-text (free). Works best in Chrome / Edge.
// Keeps listening while you talk, then sends automatically after a short pause.
// Click the mic again to stop and send immediately.
export default function useSpeech(onFinal) {
  const SR =
    typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const supported = Boolean(SR);
  const recRef = useRef(null);
  const silenceTimer = useRef(null);
  const noticeTimer = useRef(null);
  const finalRef = useRef(onFinal);
  finalRef.current = onFinal;
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");

  const showNotice = useCallback((msg) => {
    setInterim(msg);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setInterim(""), 6000);
  }, []);

  useEffect(
    () => () => {
      clearTimeout(silenceTimer.current);
      clearTimeout(noticeTimer.current);
      recRef.current?.abort();
    },
    []
  );

  const start = useCallback(() => {
    if (!SR || recRef.current) return;
    clearTimeout(noticeTimer.current);

    const rec = new SR();
    rec.lang = "en-IN";
    rec.continuous = true; // do not cut off at the first pause
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let finalText = "";
    let lastInterim = "";
    let failed = false;

    const armSilenceTimer = () => {
      clearTimeout(silenceTimer.current);
      silenceTimer.current = setTimeout(() => rec.stop(), 1800); // send 1.8s after you stop talking
    };

    rec.onresult = (e) => {
      let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t + " ";
        else interimText += t;
      }
      lastInterim = interimText;
      setInterim((finalText + interimText).trim());
      armSilenceTimer();
    };

    rec.onerror = (e) => {
      if (e.error === "aborted") return;
      if (e.error === "no-speech" && finalText) return;
      failed = true;
      showNotice(ERRORS[e.error] || `⚠ Mic error: ${e.error}`);
    };

    rec.onend = () => {
      clearTimeout(silenceTimer.current);
      recRef.current = null;
      setListening(false);
      const text = (finalText || lastInterim).trim();
      if (text) {
        setInterim("");
        finalRef.current(text);
      } else if (!failed) {
        setInterim("");
      }
    };

    recRef.current = rec;
    setListening(true);
    setInterim("");
    try {
      rec.start();
    } catch {
      recRef.current = null;
      setListening(false);
    }
  }, [SR, showNotice]);

  const stop = useCallback(() => recRef.current?.stop(), []);

  return { supported, listening, interim, start, stop };
}