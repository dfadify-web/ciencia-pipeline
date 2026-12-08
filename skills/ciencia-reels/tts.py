"""Voz con edge-tts y tiempos por palabra. Uso: python tts.py trabajo.json
trabajo.json = {"voz": "...", "ritmo": "+4%", "items": [{"texto": "...", "mp3": "...", "json": "..."}]}"""
import asyncio
import json
import sys

import edge_tts


async def one(item, voz, ritmo):
    words = []
    com = edge_tts.Communicate(item["texto"], voz, rate=ritmo, boundary="WordBoundary")
    with open(item["mp3"], "wb") as audio:
        async for chunk in com.stream():
            if chunk["type"] == "audio":
                audio.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({"w": chunk["text"], "t": chunk["offset"] / 1e7, "d": chunk["duration"] / 1e7})
    if not words:
        raise RuntimeError("la voz no devolvió tiempos por palabra")
    with open(item["json"], "w", encoding="utf-8") as f:
        json.dump(words, f, ensure_ascii=False)


async def main():
    with open(sys.argv[1], encoding="utf-8") as f:
        job = json.load(f)
    for item in job["items"]:
        await one(item, job["voz"], job.get("ritmo", "+0%"))
        print("voz:", item["texto"][:50])


asyncio.run(main())
