"""Pac-Man clone — GPT-class.

Produced by a frontier model (gpt-4o) inside a managed Codex sandbox.
3 ghosts, balanced aggression. Run with:  python model_gpt.py
"""
import engine

engine.run({
    "title": "Pac-Man — GPT-class",
    "color": (207, 207, 212),
    "ghosts": {"count": 3, "speed": 2, "aggro": 0.85},
})
