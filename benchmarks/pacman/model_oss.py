"""Pac-Man clone — OSS-class.

Produced by a local open-weights model (llama) under a pip environment.
2 ghosts, cautious movement (lower aggression). Run with:  python model_oss.py
"""
import engine

engine.run({
    "title": "Pac-Man — OSS-class",
    "color": (136, 136, 144),
    "ghosts": {"count": 2, "speed": 2, "aggro": 0.6},
})
