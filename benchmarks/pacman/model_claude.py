"""Pac-Man clone — Claude-class.

Produced by a frontier model (claude) under a uv-managed environment.
4 ghosts, high aggression. Run with:  python model_claude.py
"""
import engine

engine.run({
    "title": "Pac-Man — Claude-class",
    "color": (168, 168, 176),
    "ghosts": {"count": 4, "speed": 2, "aggro": 0.95},
})
