"""LangGraph flow:  supervisor (orchestrator) -> student -> (student ...) -> END

- Supervisor picks 1-2 students and a discussion type. Its output is validated with Pydantic.
- Student node generates ONE validated reply per visit (and may run a role-allowed tool),
  then loops until nobody is pending, so each reply streams to the UI immediately.
"""
import json
import os
import random
import re
from typing import Dict, List, Literal, Optional, TypedDict, get_args

from dotenv import load_dotenv
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_groq import ChatGroq
from langgraph.graph import END, StateGraph
from pydantic import BaseModel, Field, ValidationError, field_validator

from personas import COMMON_RULES, STUDENTS, TOOL_ACCESS, TYPE_HINTS
from tools import run_tool

load_dotenv()
MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")

# gpt-oss models "think" first and that counts toward max_tokens, so keep effort low + headroom.
_extra = {"reasoning_effort": "low"} if "gpt-oss" in MODEL else {}
student_llm = ChatGroq(model=MODEL, temperature=0.8, max_tokens=400, **_extra)
router_llm = ChatGroq(model=MODEL, temperature=0, max_tokens=400, **_extra)

# ------------------------------------------------------------------ Pydantic models
StudentName = Literal["Anjali", "Rohan", "Priya", "Amit", "Neha"]
DiscussionType = Literal["explain", "challenge", "example", "code", "metrics", "summarize"]
assert set(get_args(StudentName)) == set(STUDENTS), "StudentName must match personas.STUDENTS"


class RouterDecision(BaseModel):
    """What the supervisor is allowed to return."""
    speakers: List[StudentName] = Field(min_length=1, max_length=2)
    discussion_type: DiscussionType = "explain"

    @field_validator("speakers", mode="before")
    @classmethod
    def _normalise(cls, v):
        if isinstance(v, str):
            v = [v]
        out: List[str] = []
        for s in v or []:
            s = str(s).strip().title()
            if s not in out:
                out.append(s)
        return out[:2]

    @field_validator("discussion_type", mode="before")
    @classmethod
    def _lower(cls, v):
        return str(v).strip().lower() if v is not None else "explain"


class StudentReply(BaseModel):
    """A validated student utterance: approved speaker, non-empty, short."""
    speaker: StudentName
    text: str

    @field_validator("text")
    @classmethod
    def _clean(cls, v: str) -> str:
        v = re.sub(r"<think>.*?</think>", "", v or "", flags=re.S)
        v = re.sub(r"\s+", " ", v).strip().strip('"')
        if not v:
            raise ValueError("empty reply")
        words = v.split()
        if len(words) > 48:
            cut = " ".join(words[:48])
            m = re.match(r"^(.*[.!?])\s", cut + " ")
            v = m.group(1) if m and len(m.group(1).split()) >= 12 else cut.rstrip(",;:") + "..."
        return v


# ------------------------------------------------------------------ state + helpers
class SessionState(TypedDict):
    transcript: List[Dict[str, str]]  # [{"speaker": "...", "text": "..."}]
    pending: List[str]                # students still to speak this round
    discussion_type: str
    last_event: Optional[Dict[str, str]]


def fmt_transcript(transcript, n=10) -> str:
    return "\n".join(f"{t['speaker']}: {t['text']}" for t in transcript[-n:])


CODE_WORDS = re.compile(r"\b(run|execute|demo|python|script|code)\b", re.I)
SHOW_METRICS = re.compile(
    r"\b(show|display|generate|plot|draw|calculate|compute)\b.{0,40}\b(matrix|metrics|numbers|chart|scores?)\b",
    re.I,
)


SUMMARY_WORDS = re.compile(r"\b(summari[sz]e|summary|recap|wrap up|what (did )?we learn)\b", re.I)


def override_type(trainer_text: str, llm_type: str) -> str:
    """Tools (code / metrics) run ONLY when the trainer explicitly asks; otherwise it's a normal discussion."""
    if SUMMARY_WORDS.search(trainer_text):
        return "summarize"
    if llm_type == "summarize":
        return llm_type
    if CODE_WORDS.search(trainer_text):
        return "code"
    if SHOW_METRICS.search(trainer_text):
        return "metrics"
    return "explain" if llm_type in ("code", "metrics") else llm_type


def mentioned_students(trainer_text: str) -> List[str]:
    found = [(m.start(), n) for n in STUDENTS for m in re.finditer(rf"\b{n}\b", trainer_text, re.I)]
    return [n for _, n in sorted(found)]


TOOL_STUDENT = {"code": "Amit", "metrics": "Neha"}


def plan_speakers(llm_speakers: List[str], dtype: str, named: List[str], last_student: Optional[str]) -> List[str]:
    if dtype == "summarize":
        return ["Anjali"]
    order: List[str] = []
    for n in named + [TOOL_STUDENT.get(dtype)] + llm_speakers:
        if n and n in STUDENTS and n not in order:
            order.append(n)
    if not order:
        order = random.sample([n for n in STUDENTS if n != last_student], 2)
    return order[:2]


def tool_for(name: str, dtype: str) -> Optional[str]:
    if dtype == "code" and name == "Amit":
        return "python_demo"
    if dtype == "metrics" and name == "Neha":
        return "confusion_matrix"
    return None


def _json_from(text: str) -> dict:
    m = re.search(r"\{.*\}", text or "", re.S)
    return json.loads(m.group(0)) if m else {}


# ------------------------------------------------------------------ nodes
async def ask_supervisor(transcript, last_student) -> Optional[RouterDecision]:
    roster = "\n".join(f"- {n}: {s['role']}" for n, s in STUDENTS.items())
    base = (
        "You are the Supervisor of a live AI classroom. Choose which 1 or 2 students speak next "
        "and the discussion type.\n"
        f"Students:\n{roster}\n\n"
        "Discussion types: explain, challenge (question an idea), example (real-world/business case), "
        "code (trainer wants something built or run in Python, Amit does it), metrics (numbers or a "
        "confusion matrix are needed, Neha does it), summarize (wrap up, Anjali does it; use it when "
        "several student replies have passed without a summary).\n\n"
        f"Recent conversation:\n{fmt_transcript(transcript)}\n\n"
        f"The last student who spoke was: {last_student}. Prefer someone else first.\n"
        'Reply ONLY with JSON like {"speakers": ["Rohan", "Priya"], "discussion_type": "challenge"}'
    )
    prompt = base
    for _ in range(2):
        try:
            res = await router_llm.ainvoke([HumanMessage(content=prompt)])
            return RouterDecision.model_validate(_json_from(res.content))
        except (ValidationError, ValueError, KeyError) as e:
            prompt = base + f"\n\nYour previous answer was invalid ({str(e)[:150]}). Use ONLY these names: {list(STUDENTS)}."
        except Exception as e:  # API error: do not retry, fall back
            print("supervisor API error:", e)
            return None
    return None


async def orchestrator(state: SessionState) -> dict:
    transcript = state["transcript"]
    last_trainer = next((t["text"] for t in reversed(transcript) if t["speaker"] == "Trainer"), "")
    last_student = next((t["speaker"] for t in reversed(transcript) if t["speaker"] in STUDENTS), None)

    decision = await ask_supervisor(transcript, last_student)
    llm_speakers = list(decision.speakers) if decision else []
    dtype = decision.discussion_type if decision else "explain"

    dtype = override_type(last_trainer, dtype)
    named = mentioned_students(last_trainer)
    return {"pending": plan_speakers(llm_speakers, dtype, named, last_student), "discussion_type": dtype}


async def student(state: SessionState) -> dict:
    name, rest = state["pending"][0], state["pending"][1:]
    dtype = state.get("discussion_type", "explain")

    result = run_tool(tool_for(name, dtype), name)  # None unless this role may use the tool
    extra = [TYPE_HINTS.get(dtype, "")]
    if result:
        extra.append(result["instruction"])

    messages = [
        SystemMessage(content=f"{STUDENTS[name]['prompt']}\n\n{COMMON_RULES}"),
        HumanMessage(
            content=(
                f"Conversation so far:\n{fmt_transcript(state['transcript'])}\n\n"
                f"Now reply as {name}. {' '.join(e for e in extra if e)}"
            )
        ),
    ]

    reply: Optional[StudentReply] = None
    for _ in range(2):
        try:
            res = await student_llm.ainvoke(messages)
            text = re.sub(rf"^{name}\s*:\s*", "", (res.content or "").strip())
            reply = StudentReply(speaker=name, text=text)
            break
        except ValidationError:
            continue  # empty / invalid -> retry once
        except Exception as e:  # API/rate-limit error: keep the class alive
            print(f"student API error ({name}):", e)
            break
    if reply is None:
        reply = StudentReply(speaker=name, text="Sorry, could you say that once more?")

    event: Dict[str, str] = {"speaker": name, "text": reply.text}
    if result:
        event["visual"] = result["html"]

    return {
        "transcript": state["transcript"] + [{"speaker": name, "text": reply.text}],
        "pending": rest,
        "last_event": event,
    }


def route_after_student(state: SessionState) -> str:
    return "student" if state["pending"] else END


builder = StateGraph(SessionState)
builder.add_node("orchestrator", orchestrator)
builder.add_node("student", student)
builder.set_entry_point("orchestrator")
builder.add_edge("orchestrator", "student")
builder.add_conditional_edges("student", route_after_student, {"student": "student", END: END})
graph = builder.compile()


def initial_state(transcript) -> SessionState:
    return {"transcript": transcript, "pending": [], "discussion_type": "explain", "last_event": None}


async def closing_summary(transcript) -> str:
    """Peer Synthesizer's wrap-up at the end of the session."""
    msgs = [
        SystemMessage(content=f"{STUDENTS['Anjali']['prompt']}\n\n{COMMON_RULES}"),
        HumanMessage(
            content=(
                f"Conversation:\n{fmt_transcript(transcript, 40)}\n\n"
                "The session is ending. As the Peer Synthesizer, summarize in 2 short sentences what "
                "the class learned and name one next step for Dr. Sam."
            )
        ),
    ]
    for _ in range(2):
        try:
            res = await student_llm.ainvoke(msgs)
            return StudentReply(speaker="Anjali", text=re.sub(r"^Anjali\s*:\s*", "", (res.content or "").strip())).text
        except ValidationError:
            continue
        except Exception as e:
            print("closing summary error:", e)
            break
    return "Great session, everyone. We learned how to measure a fraud detector with a confusion matrix and why accuracy alone can mislead."