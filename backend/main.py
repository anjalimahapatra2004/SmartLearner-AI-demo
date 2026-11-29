"""Run:  uvicorn main:app --reload --port 8000        WebSocket: ws://localhost:8000/ws

Client -> server:
  {"type": "trainer_message", "text": "..."}
  {"type": "start_mission"}
  {"type": "end_session"}

Server -> client:
  {"type": "message", "speaker": "Trainer"|"Mission Control"|<student>, "text": "...", "visual": "<html>"?}
  {"type": "next_speakers", "speakers": [...], "discussion_type": "..."}
  {"type": "turn_done"}
  {"type": "feedback", "data": {...}}
  {"type": "error", "message": "..."}
"""
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from extras import maybe_visual, score_session
from graph import closing_summary, graph, initial_state
from personas import STUDENTS
from tools import MISSIONS, mission_html

app = FastAPI(title="SmartLearner AI")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/")
def health():
    return {"status": "ok", "students": {n: s["role"] for n, s in STUDENTS.items()}}


async def run_turn(ws: WebSocket, transcript: list) -> list:
    """Run the classroom graph once and stream each student's reply."""
    try:
        async for update in graph.astream(initial_state(transcript), stream_mode="updates"):
            if "orchestrator" in update:
                u = update["orchestrator"]
                await ws.send_json(
                    {"type": "next_speakers", "speakers": u["pending"], "discussion_type": u["discussion_type"]}
                )
            if "student" in update:
                transcript = update["student"]["transcript"]
                await ws.send_json({"type": "message", **update["student"]["last_event"]})
    except WebSocketDisconnect:
        raise
    except Exception as e:  # never leave the UI hanging
        print("turn error:", e)
        await ws.send_json({"type": "error", "message": "The classroom hit a problem. Please try again."})
    await ws.send_json({"type": "turn_done"})
    return transcript


@app.websocket("/ws")
async def ws_endpoint(ws: WebSocket):
    await ws.accept()
    transcript: list = []  # shared classroom memory for this session
    try:
        while True:
            msg = await ws.receive_json()
            kind = msg.get("type")

            if kind == "start_mission":
                mission = MISSIONS["fraud"]
                transcript.append({"speaker": "Mission Control", "text": mission["briefing"]})
                await ws.send_json(
                    {"type": "message", "speaker": "Mission Control", "text": mission["briefing"],
                     "visual": mission_html(mission)}
                )
                transcript = await run_turn(ws, transcript)

            elif kind == "trainer_message":
                text = str(msg.get("text", "")).strip()[:500]
                if not text:
                    continue
                transcript.append({"speaker": "Trainer", "text": text})
                payload = {"type": "message", "speaker": "Trainer", "text": text}
                html = await maybe_visual(text)
                if html:
                    payload["visual"] = html
                await ws.send_json(payload)
                transcript = await run_turn(ws, transcript)

            elif kind == "end_session":
                summary = await closing_summary(transcript)
                transcript.append({"speaker": "Anjali", "text": summary})
                await ws.send_json({"type": "message", "speaker": "Anjali", "text": summary})
                await ws.send_json({"type": "feedback", "data": await score_session(transcript)})
    except WebSocketDisconnect:
        pass
