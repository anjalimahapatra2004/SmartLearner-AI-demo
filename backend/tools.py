"""Server-side tools. Fixed, safe functions (the LLM never writes code that gets executed).

Access is controlled by personas.TOOL_ACCESS:
  Neha (Metrics Analyst)  -> confusion_matrix
  Amit (Hands-on Builder) -> python_demo
"""
import html
import inspect
import random
from typing import Dict, List, Optional, Tuple

from personas import TOOL_ACCESS


# ---------------------------------------------------------------- the actual Python "demo"
def simulate_transactions(n: int = 1000, fraud_rate: float = 0.05, seed: int = 7) -> Tuple[List[int], List[float]]:
    rng = random.Random(seed)
    y_true, scores = [], []
    for _ in range(n):
        is_fraud = 1 if rng.random() < fraud_rate else 0
        score = rng.gauss(0.68, 0.18) if is_fraud else rng.gauss(0.30, 0.17)
        y_true.append(is_fraud)
        scores.append(min(1.0, max(0.0, score)))
    return y_true, scores


def confusion_counts(y_true, y_pred):
    tp = fp = fn = tn = 0
    for t, p in zip(y_true, y_pred):
        if t == 1 and p == 1:
            tp += 1
        elif t == 0 and p == 1:
            fp += 1
        elif t == 1 and p == 0:
            fn += 1
        else:
            tn += 1
    return tp, fp, fn, tn


def run_fraud_demo(n: int = 1000, fraud_rate: float = 0.05, threshold: float = 0.5) -> Dict:
    y_true, scores = simulate_transactions(n, fraud_rate)
    y_pred = [1 if s >= threshold else 0 for s in scores]
    tp, fp, fn, tn = confusion_counts(y_true, y_pred)
    total = tp + fp + fn + tn
    accuracy = (tp + tn) / total if total else 0.0
    precision = tp / (tp + fp) if (tp + fp) else 0.0
    recall = tp / (tp + fn) if (tp + fn) else 0.0
    f1 = 2 * precision * recall / (precision + recall) if (precision + recall) else 0.0
    return dict(n=n, fraud_rate=fraud_rate, threshold=threshold, tp=tp, fp=fp, fn=fn, tn=tn,
                accuracy=accuracy, precision=precision, recall=recall, f1=f1)


def summary_text(r: Dict) -> str:
    return (
        f"{r['n']} transactions, {r['fraud_rate']:.0%} fraud, threshold {r['threshold']}: "
        f"TP={r['tp']}, FP={r['fp']}, FN={r['fn']}, TN={r['tn']}; accuracy {r['accuracy']:.1%}, "
        f"precision {r['precision']:.1%}, recall {r['recall']:.1%}, F1 {r['f1']:.1%}"
    )


# ---------------------------------------------------------------- HTML for the whiteboard
_BASE = "font-family:system-ui,Segoe UI,sans-serif;padding:18px;color:#1e1b3a;"


def render_matrix_html(r: Dict) -> str:
    cell = "border:2px solid #fff;padding:16px 26px;"
    return f"""
<div style="{_BASE}">
  <h3 style="margin:0 0 4px">Confusion Matrix - Fraud Detection Demo</h3>
  <div style="font-size:12px;color:#64748b;margin-bottom:12px">Generated live by Neha (Metrics Analyst) - {r['n']} simulated transactions, {r['fraud_rate']:.0%} fraud, threshold {r['threshold']}</div>
  <table style="border-collapse:collapse;text-align:center;font-size:15px">
    <tr><td></td><td></td><th colspan="2" style="padding:6px">Predicted</th></tr>
    <tr><td></td><td></td><th style="padding:6px">Fraud</th><th style="padding:6px">Genuine</th></tr>
    <tr><th rowspan="2" style="padding:6px">Actual</th><th style="padding:6px">Fraud</th>
      <td style="background:#d1fae5;{cell}"><b style="font-size:22px">{r['tp']}</b><br>True Positive</td>
      <td style="background:#fee2e2;{cell}"><b style="font-size:22px">{r['fn']}</b><br>False Negative</td></tr>
    <tr><th style="padding:6px">Genuine</th>
      <td style="background:#fee2e2;{cell}"><b style="font-size:22px">{r['fp']}</b><br>False Positive</td>
      <td style="background:#d1fae5;{cell}"><b style="font-size:22px">{r['tn']}</b><br>True Negative</td></tr>
  </table>
  <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
    <div style="background:#ede9fe;border-radius:12px;padding:10px 16px"><div style="font-size:11px;color:#6d28d9">Accuracy</div><b style="font-size:20px">{r['accuracy']:.1%}</b></div>
    <div style="background:#ede9fe;border-radius:12px;padding:10px 16px"><div style="font-size:11px;color:#6d28d9">Precision</div><b style="font-size:20px">{r['precision']:.1%}</b></div>
    <div style="background:#ede9fe;border-radius:12px;padding:10px 16px"><div style="font-size:11px;color:#6d28d9">Recall</div><b style="font-size:20px">{r['recall']:.1%}</b></div>
    <div style="background:#ede9fe;border-radius:12px;padding:10px 16px"><div style="font-size:11px;color:#6d28d9">F1-score</div><b style="font-size:20px">{r['f1']:.1%}</b></div>
  </div>
</div>"""


_USAGE = """y_true, scores = simulate_transactions(n=1000, fraud_rate=0.05)
y_pred = [1 if s >= 0.5 else 0 for s in scores]
tp, fp, fn, tn = confusion_counts(y_true, y_pred)

accuracy  = (tp + tn) / len(y_true)
precision = tp / (tp + fp)
recall    = tp / (tp + fn)"""


def render_code_html(r: Dict) -> str:
    try:
        src = inspect.getsource(confusion_counts)
    except (OSError, TypeError):
        src = "def confusion_counts(y_true, y_pred): ..."
    out = (
        f"tp, fp, fn, tn = {r['tp']}, {r['fp']}, {r['fn']}, {r['tn']}\n"
        f"accuracy  = {r['accuracy']:.3f}\nprecision = {r['precision']:.3f}\n"
        f"recall    = {r['recall']:.3f}\nf1        = {r['f1']:.3f}"
    )
    pre = "background:#0f172a;color:#e2e8f0;border-radius:12px;padding:14px;font-size:13px;line-height:1.5;overflow:auto;margin:0"
    return f"""
<div style="{_BASE}">
  <h3 style="margin:0 0 4px">Python Demo - run live by Amit (Hands-on Builder)</h3>
  <div style="font-size:12px;color:#64748b;margin-bottom:10px">This exact code ran on the server. Output below is real.</div>
  <pre style="{pre}">{html.escape(src.strip())}

{html.escape(_USAGE)}</pre>
  <div style="font-size:12px;font-weight:700;margin:12px 0 4px;color:#047857">Output</div>
  <pre style="{pre};background:#064e3b;color:#d1fae5">{html.escape(out)}</pre>
</div>"""


# ---------------------------------------------------------------- missions
MISSIONS = {
    "fraud": {
        "title": "Mission: Protect the Banking Network",
        "briefing": (
            "Mission: Protect the banking network. Identify fraudulent transactions before they "
            "cause damage. Team, assess the risks, build a detector and prove it works."
        ),
        "objectives": [
            "Understand what a good fraud detector must catch",
            "Measure it with a confusion matrix",
            "Challenge each other's assumptions",
            "Agree on the trade-off between false alarms and missed fraud",
        ],
    }
}


def mission_html(m: Dict) -> str:
    items = "".join(f"<li style='margin:6px 0'>{html.escape(o)}</li>" for o in m["objectives"])
    return f"""
<div style="font-family:system-ui,Segoe UI,sans-serif;height:100%;box-sizing:border-box;padding:28px;background:linear-gradient(135deg,#0b1020,#1e1b4b);color:#f8fafc">
  <div style="font-size:12px;letter-spacing:3px;color:#fbbf24">CLASSIFIED - SMARTLEARNER OPERATIONS</div>
  <h2 style="margin:10px 0 8px;font-size:26px">{html.escape(m['title'])}</h2>
  <p style="color:#cbd5e1;line-height:1.6;max-width:560px">{html.escape(m['briefing'])}</p>
  <div style="margin-top:16px;font-weight:700;color:#fbbf24">Objectives</div>
  <ul style="color:#e2e8f0;padding-left:20px">{items}</ul>
</div>"""


# ---------------------------------------------------------------- dispatcher
def run_tool(tool: Optional[str], student: str) -> Optional[Dict]:
    """Returns {"html", "instruction"} or None. Refuses tools the student isn't allowed to use."""
    if not tool or tool not in TOOL_ACCESS.get(student, set()):
        return None
    r = run_fraud_demo()
    if tool == "confusion_matrix":
        return {
            "html": render_matrix_html(r),
            "instruction": (
                "You just generated the confusion matrix on the shared whiteboard from a simulated "
                f"fraud dataset: {summary_text(r)}. Explain what these numbers really mean, quoting one "
                "or two of the real numbers."
            ),
        }
    if tool == "python_demo":
        return {
            "html": render_code_html(r),
            "instruction": (
                "You just ran a Python demo that is now on the whiteboard. Results: "
                f"{summary_text(r)}. Say briefly what the code does and what the output shows, "
                "quoting one real number."
            ),
        }
    return None
