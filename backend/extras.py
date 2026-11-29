"""Static whiteboard visual + validated end-of-session scoring."""
import json
import re
from typing import Dict, List, Optional

from langchain_core.messages import HumanMessage
from pydantic import BaseModel, field_validator

import graph as g  # use g.router_llm at call time

CONFUSION_HTML = """
<div style="font-family:system-ui;padding:16px">
  <h3 style="margin:0 0 12px">Confusion Matrix</h3>
  <table style="border-collapse:collapse;text-align:center;font-size:15px">
    <tr><td></td><td></td><th colspan="2" style="padding:6px">Predicted</th></tr>
    <tr><td></td><td></td><th style="padding:6px">Positive</th><th style="padding:6px">Negative</th></tr>
    <tr><th rowspan="2" style="padding:6px">Actual</th><th style="padding:6px">Positive</th>
      <td style="background:#d1fae5;border:1px solid #fff;padding:18px 28px"><b>TP</b><br>True Positive</td>
      <td style="background:#fee2e2;border:1px solid #fff;padding:18px 28px"><b>FN</b><br>False Negative</td></tr>
    <tr><th style="padding:6px">Negative</th>
      <td style="background:#fee2e2;border:1px solid #fff;padding:18px 28px"><b>FP</b><br>False Positive</td>
      <td style="background:#d1fae5;border:1px solid #fff;padding:18px 28px"><b>TN</b><br>True Negative</td></tr>
  </table>
  <p style="margin-top:14px;font-size:14px;line-height:1.7">
    <b>Accuracy</b> = (TP+TN) / All<br>
    <b>Precision</b> = TP / (TP+FP)<br>
    <b>Recall</b> = TP / (TP+FN)<br>
    <b>F1</b> = 2 x Precision x Recall / (Precision + Recall)
  </p>
</div>
"""


async def maybe_visual(trainer_text: str) -> Optional[str]:
    """Teaching slide shown right away; Neha's live-data matrix replaces it when she speaks."""
    if "confusion matrix" in trainer_text.lower():
        return CONFUSION_HTML
    return None


class ScoreCard(BaseModel):
    communication: int
    confidence: int
    relevance: int
    tip: str = "Add more real-world examples."
    summary: str = "Session completed."

    @field_validator("communication", "confidence", "relevance", mode="before")
    @classmethod
    def _clamp(cls, v):
        return max(0, min(100, int(float(v))))


async def score_session(transcript: List[Dict[str, str]]) -> Dict:
    prompt = (
        "Evaluate the TRAINER (Dr. Sam) in this training session transcript.\n"
        f"{g.fmt_transcript(transcript, 40)}\n\n"
        "Return ONLY JSON: "
        '{"communication": 0-100, "confidence": 0-100, "relevance": 0-100, '
        '"tip": "one short improvement tip", "summary": "2 sentence summary"}'
    )
    for _ in range(2):
        try:
            res = await g.router_llm.ainvoke([HumanMessage(content=prompt)])
            return ScoreCard.model_validate(g._json_from(res.content)).model_dump()
        except Exception as e:
            print("score error:", e)
    return ScoreCard(communication=85, confidence=80, relevance=85).model_dump()
