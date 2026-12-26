import copy
import random


def is_valid_board(board):
    """Check that the current 9x9 board has no duplicate numbers in any row, col, or 3x3 box."""
    if not board or len(board) != 9 or any(len(row) != 9 for row in board):
        return False, "Board must be 9x9."

    for r in range(9):
        seen = set()
        for c in range(9):
            val = board[r][c]
            if not isinstance(val, int) or val < 0 or val > 9:
                return False, f"Invalid value at row {r+1}, col {c+1}."
            if val != 0:
                if val in seen:
                    return False, f"Duplicate {val} in row {r+1}."
                seen.add(val)

    for c in range(9):
        seen = set()
        for r in range(9):
            val = board[r][c]
            if val != 0:
                if val in seen:
                    return False, f"Duplicate {val} in column {c+1}."
                seen.add(val)

    for br in range(0, 9, 3):
        for bc in range(0, 9, 3):
            seen = set()
            for r in range(br, br + 3):
                for c in range(bc, bc + 3):
                    val = board[r][c]
                    if val != 0:
                        if val in seen:
                            return False, f"Duplicate {val} in 3x3 box."
                        seen.add(val)

    return True, None


def _get_candidates(board, r, c):
    used = set(board[r])
    used.update(board[i][c] for i in range(9))
    br, bc = (r // 3) * 3, (c // 3) * 3
    for i in range(br, br + 3):
        for j in range(bc, bc + 3):
            used.add(board[i][j])
    return [n for n in range(1, 10) if n not in used]


def _find_best_empty(board):
    """MRV heuristic: pick the empty cell with the fewest valid candidates."""
    best = None
    best_cands = None
    for r in range(9):
        for c in range(9):
            if board[r][c] == 0:
                cands = _get_candidates(board, r, c)
                if not cands:
                    return (r, c), []
                if best is None or len(cands) < len(best_cands):
                    best = (r, c)
                    best_cands = cands
                    if len(best_cands) == 1:
                        return best, best_cands
    return best, best_cands


def solve_sudoku_detailed(board, record_steps=False, max_steps=600):
    """
    Solve a 9x9 Sudoku board using MRV backtracking.
    Returns (solved_board_or_None, steps_list, error_msg).
    """
    valid, err = is_valid_board(board)
    if not valid:
        return None, [], err

    b = copy.deepcopy(board)
    steps = []

    def solve():
        cell, cands = _find_best_empty(b)
        if cell is None:
            return True
        r, c = cell
        for num in cands:
            b[r][c] = num
            if record_steps and len(steps) < max_steps:
                steps.append([r, c, num])
            if solve():
                return True
            b[r][c] = 0
            if record_steps and len(steps) < max_steps:
                steps.append([r, c, 0])
        return False

    if solve():
        return b, steps, None
    return None, steps, "No valid solution exists for this puzzle."


def solve_sudoku(board):
    """Backward-compatible solver returning solved board or original if unsolvable."""
    solved, _, _ = solve_sudoku_detailed(board, record_steps=False)
    return solved if solved is not None else board


def generate_sudoku(difficulty="medium"):
    """Generate a valid 9x9 Sudoku puzzle for 'easy', 'medium', or 'hard'."""
    board = [[0] * 9 for _ in range(9)]

    # Fill diagonal 3x3 boxes randomly first (they are independent)
    for box in range(0, 9, 3):
        nums = list(range(1, 10))
        random.shuffle(nums)
        idx = 0
        for r in range(box, box + 3):
            for c in range(box, box + 3):
                board[r][c] = nums[idx]
                idx += 1

    solved, _, _ = solve_sudoku_detailed(board, record_steps=False)
    if solved is None:
        solved = board

    clues_map = {"easy": 40, "medium": 31, "hard": 24}
    target_clues = clues_map.get(difficulty, 31)
    cells_to_remove = 81 - target_clues

    puzzle = copy.deepcopy(solved)
    positions = [(r, c) for r in range(9) for c in range(9)]
    random.shuffle(positions)

    for r, c in positions[:cells_to_remove]:
        puzzle[r][c] = 0

    return puzzle, solved


def get_sudoku_hint(board):
    """Return a single hint [r, c, val] for an empty cell, or None if unsolvable/full."""
    solved, _, err = solve_sudoku_detailed(board, record_steps=False)
    if solved is None:
        return None, err
    empties = [(r, c) for r in range(9) for c in range(9) if board[r][c] == 0]
    if not empties:
        return None, "Board is already complete."
    r, c = random.choice(empties)
    return {"row": r, "col": c, "value": solved[r][c]}, None
