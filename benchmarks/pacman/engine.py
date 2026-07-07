"""Shared Pac-Man engine for the LLM benchmark clones.

Each model-specific script (model_gpt.py, model_claude.py, model_oss.py)
imports this module and runs ``run()`` with a small config describing how that
model solved the task (ghost count, speed, aggression, colour, ...).

Run locally:
    pip install pygame
    python benchmarks/pacman/model_gpt.py
"""

import math
import random
import pygame

RAW = [
    "###################",
    "#........#........#",
    "#.##.###.#.###.##.#",
    "#.................#",
    "#.##.#.#####.#.##.#",
    "#....#...#...#....#",
    "####.###.#.###.####",
    "#......#.#.#......#",
    "#.####.#.#.#.####.#",
    "#......#...#......#",
    "####.#.#####.#.####",
    "#....#.#.#.#.#....#",
    "#.##.#.#.#.#.#.##.#",
    "#........#........#",
    "#.##.###.#.###.##.#",
    "#..#.....#.....#..#",
    "##.#.#.#####.#.#.##",
    "#....#...#...#....#",
    "#.######.#.######.#",
    "#.................#",
    "###################",
]

ROWS = len(RAW)
COLS = len(RAW[0])
TILE = 30

PAC_START = (19, 9)
GHOST_STARTS = [(9, 7), (9, 8), (9, 9), (9, 10)]

DIRS = {
    "up": (0, -1), "down": (0, 1), "left": (-1, 0), "right": (1, 0), "none": (0, 0)
}


def is_wall(r, c):
    if r < 0 or r >= ROWS or c < 0 or c >= COLS:
        return True
    return RAW[r][c] == "#"


def build_dots():
    dots = [[1 if RAW[r][c] == "." else 0 for c in range(COLS)] for r in range(ROWS)]
    dots[PAC_START[0]][PAC_START[1]] = 0
    for r, c in GHOST_STARTS:
        dots[r][c] = 0
    return dots


def tile_center(r, c):
    return (c * TILE + TILE // 2, r * TILE + TILE // 2)


def at_center(e):
    return (e[0] - TILE // 2) % TILE == 0 and (e[1] - TILE // 2) % TILE == 0


class Entity:
    def __init__(self, r, c, speed):
        x, y = tile_center(r, c)
        self.x, self.y = x, y
        self.tx, self.ty = x, y
        self.dir = DIRS["none"]
        self.want = DIRS["none"]
        self.speed = speed
        self.at_center = True


def move_entity(e):
    if e.at_center:
        c = (e.x - TILE // 2) // TILE
        r = (e.y - TILE // 2) // TILE
        if e.want != DIRS["none"] and not is_wall(r + e.want[1], c + e.want[0]):
            e.dir = e.want
        if e.dir != DIRS["none"] and is_wall(r + e.dir[1], c + e.dir[0]):
            e.dir = DIRS["none"]
        e.tx = e.x + e.dir[0] * TILE
        e.ty = e.y + e.dir[1] * TILE
    if e.dir == DIRS["none"]:
        e.at_center = True
        return
    if e.tx > e.x:
        e.x = min(e.tx, e.x + e.speed)
    elif e.tx < e.x:
        e.x = max(e.tx, e.x - e.speed)
    if e.ty > e.y:
        e.y = min(e.ty, e.y + e.speed)
    elif e.ty < e.y:
        e.y = max(e.ty, e.y - e.speed)
    e.at_center = (e.x == e.tx and e.y == e.ty)


def run(config):
    pygame.init()
    size = (COLS * TILE, ROWS * TILE)
    screen = pygame.display.set_mode(size)
    pygame.display.set_caption(config.get("title", "Pac-Man"))
    clock = pygame.time.Clock()
    font = pygame.font.SysFont("arial", 18)

    ghosts_cfg = config["ghosts"]
    ghost_count = ghosts_cfg["count"]
    ghost_speed = ghosts_cfg["speed"]
    aggro = ghosts_cfg.get("aggro", 0.8)
    ghost_color = config.get("color", (200, 200, 210))

    dots = build_dots()
    total = sum(sum(row) for row in dots)
    pac = Entity(*PAC_START, 3)
    ghosts = [Entity(*GHOST_STARTS[i], ghost_speed) for i in range(ghost_count)]
    score = 0
    lives = 3
    state = "play"
    mouth = 0
    fright = 0

    def reset_positions():
        nonlocal pac, ghosts
        pac = Entity(*PAC_START, 3)
        ghosts = [Entity(*GHOST_STARTS[i], ghost_speed) for i in range(ghost_count)]

    running = True
    while running:
        for ev in pygame.event.get():
            if ev.type == pygame.QUIT:
                running = False
            elif ev.type == pygame.KEYDOWN:
                if ev.key == pygame.K_UP:
                    pac.want = DIRS["up"]
                elif ev.key == pygame.K_DOWN:
                    pac.want = DIRS["down"]
                elif ev.key == pygame.K_LEFT:
                    pac.want = DIRS["left"]
                elif ev.key == pygame.K_RIGHT:
                    pac.want = DIRS["right"]

        if state == "play":
            move_entity(pac)
            c = round((pac.x - TILE // 2) / TILE)
            r = round((pac.y - TILE // 2) / TILE)
            if 0 <= r < ROWS and 0 <= c < COLS and dots[r][c]:
                dots[r][c] = 0
                score += 10
                total -= 1
                if total <= 0:
                    state = "win"
            for g in ghosts:
                if g.at_center:
                    gc = (g.x - TILE // 2) // TILE
                    gr = (g.y - TILE // 2) // TILE
                    options = []
                    back = (-g.dir[0], -g.dir[1])
                    for d in (DIRS["up"], DIRS["down"], DIRS["left"], DIRS["right"]):
                        if d == back:
                            continue
                        if not is_wall(gr + d[1], gc + d[0]):
                            options.append(d)
                    if not options:
                        g.dir = back
                    else:
                        if fright > 0:
                            g.dir = random.choice(options)
                        else:
                            best, best_dist = options[0], float("inf")
                            pc = (pac.x - TILE // 2) // TILE
                            pr = (pac.y - TILE // 2) // TILE
                            for d in options:
                                nr, nc = gr + d[1], gc + d[0]
                                dist = (nr - pr) ** 2 + (nc - pc) ** 2
                                dist += random.random() * (1 - aggro) * 50
                                if dist < best_dist:
                                    best, best_dist = d, dist
                            g.dir = best
                move_entity(g)
            # collisions
            for g in ghosts:
                dx, dy = g.x - pac.x, g.y - pac.y
                if dx * dx + dy * dy < (TILE * 0.6) ** 2:
                    if fright > 0:
                        fright = 0
                        idx = ghosts.index(g)
                        g.x, g.y = tile_center(*GHOST_STARTS[idx])
                        g.at_center = True
                        g.tx, g.ty = g.x, g.y
                        score += 50
                    else:
                        lives -= 1
                        if lives <= 0:
                            state = "dead"
                        else:
                            reset_positions()
                        break
            if fright > 0:
                fright -= 1
            mouth += 0.15

        # draw
        screen.fill((0, 0, 0))
        for r in range(ROWS):
            for c in range(COLS):
                if RAW[r][c] == "#":
                    pygame.draw.rect(screen, (40, 40, 46),
                                     (c * TILE + 1, r * TILE + 1, TILE - 2, TILE - 2),
                                     border_radius=int(TILE * 0.22))
                elif dots[r][c]:
                    pygame.draw.circle(screen, (185, 185, 192),
                                       (c * TILE + TILE // 2, r * TILE + TILE // 2),
                                       max(1.5, TILE * 0.08))
        # pacman
        rad = TILE * 0.42
        ang = math.pi / 4 * (0.4 + 0.6 * ((math.sin(mouth) + 1) / 2))
        base = 0
        if pac.dir[0] == 1:
            base = 0
        elif pac.dir[0] == -1:
            base = math.pi
        elif pac.dir[1] == -1:
            base = -math.pi / 2
        elif pac.dir[1] == 1:
            base = math.pi / 2
        pygame.draw.arc(screen, (245, 245, 247),
                        (pac.x - rad, pac.y - rad, rad * 2, rad * 2),
                        base + ang, base - ang + math.pi * 2)
        pygame.draw.line(screen, (245, 245, 247), (pac.x, pac.y),
                         (pac.x + rad * math.cos(base + ang), pac.y + rad * math.sin(base + ang)))
        pygame.draw.line(screen, (245, 245, 247), (pac.x, pac.y),
                         (pac.x + rad * math.cos(base - ang), pac.y + rad * math.sin(base - ang)))
        # ghosts
        for g in ghosts:
            col = (90, 90, 97) if fright > 0 else ghost_color
            gr = TILE * 0.4
            pygame.draw.circle(screen, col, (g.x, g.y - gr * 0.1), gr)
            pygame.draw.rect(screen, col, (g.x - gr, g.y - gr * 0.1, gr * 2, gr * 0.8))
            eye = (0, 0, 0) if fright > 0 else (12, 12, 14)
            pygame.draw.circle(screen, eye, (g.x - gr * 0.35, g.y - gr * 0.15), gr * 0.18)
            pygame.draw.circle(screen, eye, (g.x + gr * 0.35, g.y - gr * 0.15), gr * 0.18)

        screen.blit(font.render("Score: %d" % score, True, (230, 230, 235)), (6, ROWS * TILE - 22))
        if state == "win":
            _banner(screen, "CLEARED", font)
        elif state == "dead":
            _banner(screen, "GAME OVER", font)

        pygame.display.flip()
        clock.tick(60)

    pygame.quit()


def _banner(screen, text, font):
    s = pygame.Surface(screen.get_size(), pygame.SRCALPHA)
    s.fill((0, 0, 0, 140))
    big = pygame.font.SysFont("arial", 40, bold=True)
    t = big.render(text, True, (245, 245, 247))
    s.blit(t, (screen.get_width() // 2 - t.get_width() // 2,
               screen.get_height() // 2 - t.get_height() // 2))
    screen.blit(s, (0, 0))
