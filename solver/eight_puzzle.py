import heapq
import random

GOAL_STATE = (1, 2, 3, 4, 5, 6, 7, 8, 0)


def _manhattan(state):
    dist = 0
    for idx, val in enumerate(state):
        if val == 0:
            continue
        r, c = divmod(idx, 3)
        tr, tc = divmod(val - 1, 3)
        dist += abs(r - tr) + abs(c - tc)
    return dist


def _neighbors(state):
    zero_idx = state.index(0)
    zr, zc = divmod(zero_idx, 3)
    for dr, dc, move_name in ((-1, 0, "Up"), (1, 0, "Down"), (0, -1, "Left"), (0, 1, "Right")):
        nr, nc = zr + dr, zc + dc
        if 0 <= nr < 3 and 0 <= nc < 3:
            n_idx = nr * 3 + nc
            lst = list(state)
            moved_tile = lst[n_idx]
            lst[zero_idx], lst[n_idx] = lst[n_idx], lst[zero_idx]
            yield tuple(lst), f"Slide {moved_tile} {move_name}"


def generate_eight_puzzle(difficulty="medium"):
    """Generate a guaranteed-solvable 3x3 sliding puzzle by random valid moves from goal."""
    steps_map = {"easy": 14, "medium": 30, "hard": 55}
    shuffle_steps = steps_map.get(difficulty, 30)

    state = GOAL_STATE
    prev = None
    for _ in range(shuffle_steps):
        cands = [nb for nb, _ in _neighbors(state) if nb != prev]
        nxt = random.choice(cands)
        prev, state = state, nxt

    if state == GOAL_STATE:
        state, _ = next(_neighbors(state))

    return [list(state[0:3]), list(state[3:6]), list(state[6:9])]


def solve_eight_puzzle(board):
    """
    Solve a 3x3 8-puzzle using A* with Manhattan Distance heuristic.
    Returns dict with 'states' (list of 3x3 boards), 'moves' (descriptions), 'nodes_explored', 'steps'.
    """
    start = tuple(val for row in board for val in row)
    if sorted(start) != list(range(9)):
        return {"states": [], "moves": [], "nodes_explored": 0, "steps": 0, "error": "Invalid 8-puzzle board."}

    if start == GOAL_STATE:
        return {"states": [board], "moves": [], "nodes_explored": 1, "steps": 0}

    open_heap = []
    gscore = {start: 0}
    parent = {start: (None, None)}
    closed = set()
    tie = 0
    heapq.heappush(open_heap, (_manhattan(start), 0, start))
    nodes_explored = 0

    while open_heap:
        _, _, cur = heapq.heappop(open_heap)
        if cur in closed:
            continue
        closed.add(cur)
        nodes_explored += 1

        if cur == GOAL_STATE:
            break

        for nb, move_desc in _neighbors(cur):
            if nb in closed:
                continue
            tentative = gscore[cur] + 1
            if tentative < gscore.get(nb, 10**9):
                gscore[nb] = tentative
                parent[nb] = (cur, move_desc)
                tie += 1
                heapq.heappush(open_heap, (tentative + _manhattan(nb), tie, nb))

    if GOAL_STATE not in parent:
        return {"states": [], "moves": [], "nodes_explored": nodes_explored, "steps": 0, "error": "Unsolvable configuration."}

    states = []
    moves = []
    cur = GOAL_STATE
    while cur is not None:
        states.append([list(cur[0:3]), list(cur[3:6]), list(cur[6:9])])
        prev_state, move_desc = parent[cur]
        if move_desc:
            moves.append(move_desc)
        cur = prev_state

    states.reverse()
    moves.reverse()

    return {
        "states": states,
        "moves": moves,
        "nodes_explored": nodes_explored,
        "steps": len(moves),
    }
