import random
from collections import deque
import heapq


def generate_maze(rows, cols, style="backtracker"):
    """
    Generate a random maze.
    0 = path, 1 = wall
    style: 'backtracker' (perfect maze) or 'braided' (adds loops for multi-path comparison)
    """
    rows = max(5, int(rows))
    cols = max(5, int(cols))
    grid = [[1 for _ in range(cols)] for _ in range(rows)]

    stack = [(0, 0)]
    grid[0][0] = 0
    while stack:
        r, c = stack[-1]
        neighbors_list = []
        for dr, dc in ((0, 1), (1, 0), (0, -1), (-1, 0)):
            nr, nc = r + 2 * dr, c + 2 * dc
            if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 1:
                neighbors_list.append((nr, nc, dr, dc))
        if neighbors_list:
            nr, nc, dr, dc = random.choice(neighbors_list)
            grid[r + dr][c + dc] = 0
            grid[nr][nc] = 0
            stack.append((nr, nc))
        else:
            stack.pop()

    if style == "braided":
        # Open ~20% of interior walls that connect two open cells for alternate paths
        for r in range(1, rows - 1):
            for c in range(1, cols - 1):
                if grid[r][c] == 1:
                    horiz = grid[r][c - 1] == 0 and grid[r][c + 1] == 0
                    vert = grid[r - 1][c] == 0 and grid[r + 1][c] == 0
                    if (horiz or vert) and random.random() < 0.22:
                        grid[r][c] = 0

    grid[0][0] = 0
    grid[rows - 1][cols - 1] = 0
    # Ensure goal is reachable if even dimensions left it walled off
    if rows >= 2 and cols >= 2 and grid[rows - 2][cols - 1] == 1 and grid[rows - 1][cols - 2] == 1:
        grid[rows - 1][cols - 2] = 0
    return grid


def neighbors(grid, r, c):
    rows, cols = len(grid), len(grid[0])
    for dr, dc in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        nr, nc = r + dr, c + dc
        if 0 <= nr < rows and 0 <= nc < cols and grid[nr][nc] == 0:
            yield nr, nc


def solve_maze_with_steps(maze, algorithm="astar"):
    """
    Solve maze and return dict with 'path', 'visited', 'nodes_explored', 'path_length'.
    Supports: 'bfs', 'dfs', 'dijkstra', 'greedy', 'astar'.
    """
    if not maze or not maze[0]:
        return {"path": [], "visited": [], "nodes_explored": 0, "path_length": 0}

    rows, cols = len(maze), len(maze[0])
    start = (0, 0)
    goal = (rows - 1, cols - 1)
    if maze[0][0] == 1 or maze[goal[0]][goal[1]] == 1:
        return {"path": [], "visited": [], "nodes_explored": 0, "path_length": 0}

    parent = {start: None}
    visited_order = []

    if algorithm == "dfs":
        stack = [start]
        visited = set([start])
        while stack:
            node = stack.pop()
            visited_order.append([node[0], node[1]])
            if node == goal:
                break
            for nb in neighbors(maze, node[0], node[1]):
                if nb not in visited:
                    visited.add(nb)
                    parent[nb] = node
                    stack.append(nb)

    elif algorithm in ("astar", "dijkstra", "greedy"):
        open_heap = []
        gscore = {start: 0}
        h_start = abs(goal[0] - start[0]) + abs(goal[1] - start[1])
        start_priority = 0 if algorithm == "dijkstra" else h_start
        heapq.heappush(open_heap, (start_priority, 0, start))
        closed = set()
        tie = 0

        while open_heap:
            _, _, node = heapq.heappop(open_heap)
            if node in closed:
                continue
            closed.add(node)
            visited_order.append([node[0], node[1]])
            if node == goal:
                break
            for nb in neighbors(maze, node[0], node[1]):
                if nb in closed:
                    continue
                tentative = gscore[node] + 1
                if tentative < gscore.get(nb, 10**9):
                    parent[nb] = node
                    gscore[nb] = tentative
                    h = abs(goal[0] - nb[0]) + abs(goal[1] - nb[1])
                    if algorithm == "dijkstra":
                        priority = tentative
                    elif algorithm == "greedy":
                        priority = h
                    else:
                        priority = tentative + h
                    tie += 1
                    heapq.heappush(open_heap, (priority, tie, nb))

    else:  # bfs
        q = deque([start])
        visited = set([start])
        while q:
            node = q.popleft()
            visited_order.append([node[0], node[1]])
            if node == goal:
                break
            for nb in neighbors(maze, node[0], node[1]):
                if nb not in visited:
                    visited.add(nb)
                    parent[nb] = node
                    q.append(nb)

    if goal not in parent:
        return {
            "path": [],
            "visited": visited_order,
            "nodes_explored": len(visited_order),
            "path_length": 0,
        }

    path = []
    cur = goal
    while cur is not None:
        path.append([cur[0], cur[1]])
        cur = parent[cur]
    path.reverse()

    return {
        "path": path,
        "visited": visited_order,
        "nodes_explored": len(visited_order),
        "path_length": len(path),
    }


def solve_maze(maze, algorithm="bfs"):
    """Backward-compatible helper returning only the path list."""
    return solve_maze_with_steps(maze, algorithm=algorithm)["path"]
