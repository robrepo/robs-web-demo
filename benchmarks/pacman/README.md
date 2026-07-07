# LLM Benchmarks — Pac-Man clones

Each subfolder/script here is a **clone of the same game, produced by a different
model under a different environment**. They are runnable locally with Python +
[pygame](https://www.pygame.org/).

## Running locally

```bash
pip install pygame
python model_gpt.py     # frontier model, Codex sandbox
python model_claude.py  # frontier model, uv environment
python model_oss.py     # local open-weights model, pip environment
```

Use the arrow keys (or WASD) to move. Eat every dot to clear the maze.

## Files

| File            | Model class      | Environment            | Behaviour                        |
|-----------------|------------------|------------------------|----------------------------------|
| `model_gpt.py`  | GPT-class        | gpt-4o · Codex sandbox | 3 ghosts, balanced aggression    |
| `model_claude.py` | Claude-class   | claude · uv env        | 4 ghosts, high aggression        |
| `model_oss.py`  | OSS-class        | local llama · pip env  | 2 ghosts, cautious movement      |
| `engine.py`     | —                | shared                 | The game engine imported by all  |

## Browser preview

The website also ships a Canvas/JavaScript port of the same benchmark so the
clones are **playable directly in the browser** without installing anything.
Open the *LLM Benchmarks* section and press **Play** on any card.
