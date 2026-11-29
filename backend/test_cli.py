"""Test the agents in the terminal, no UI needed:  python test_cli.py"""
import asyncio

from graph import graph


async def main():
    transcript = []
    print("Type as the Trainer (Ctrl+C to quit). Try: 'Today we will learn the confusion matrix'\n")
    while True:
        text = input("Trainer: ").strip()
        if not text:
            continue
        transcript.append({"speaker": "Trainer", "text": text})
        state = {"transcript": transcript, "pending": [], "last_event": None}
        async for update in graph.astream(state, stream_mode="updates"):
            if "student" in update:
                ev = update["student"]["last_event"]
                transcript = update["student"]["transcript"]
                print(f"{ev['speaker']}: {ev['text']}")
        print()


asyncio.run(main())