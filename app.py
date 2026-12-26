import time
from flask import Flask, render_template, request, jsonify
from solver.sudoku_solver import (
    solve_sudoku_detailed,
    generate_sudoku,
    get_sudoku_hint,
)
from solver.maze_solver import solve_maze_with_steps, generate_maze
from solver.tic_tac_toe import TicTacToeAI
from solver.hanoi_solver import hanoi_moves
from solver.eight_puzzle import generate_eight_puzzle, solve_eight_puzzle

app = Flask(__name__, static_folder="static", template_folder="templates")


@app.route("/")
def home():
    return render_template("home.html")


@app.route("/dashboard")
def dashboard():
    return render_template("dashboard.html")


@app.route("/sudoku")
def sudoku_page():
    return render_template("sudoku.html")


@app.route("/tictactoe")
def tictactoe_page():
    return render_template("tictactoe.html")


@app.route("/maze")
def maze_page():
    return render_template("maze.html")


@app.route("/hanoi")
def hanoi_page():
    return render_template("hanoi.html")


@app.route("/eight-puzzle")
def eight_puzzle_page():
    return render_template("eight_puzzle.html")


# API: Sudoku solver, generator, and hint
@app.route("/api/sudoku", methods=["POST"])
def api_sudoku():
    data = request.get_json() or {}
    board = data.get("board")
    record_steps = bool(data.get("record_steps", False))
    t0 = time.perf_counter()
    solution, steps, err = solve_sudoku_detailed(board, record_steps=record_steps)
    elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
    if err:
        return jsonify({"solution": None, "error": err, "time_ms": elapsed_ms}), 400
    return jsonify({"solution": solution, "steps": steps, "time_ms": elapsed_ms})


@app.route("/api/sudoku/generate", methods=["POST"])
def api_sudoku_generate():
    data = request.get_json() or {}
    difficulty = data.get("difficulty", "medium")
    puzzle, _ = generate_sudoku(difficulty=difficulty)
    return jsonify({"puzzle": puzzle, "difficulty": difficulty})


@app.route("/api/sudoku/hint", methods=["POST"])
def api_sudoku_hint():
    data = request.get_json() or {}
    board = data.get("board")
    hint, err = get_sudoku_hint(board)
    if err:
        return jsonify({"hint": None, "error": err}), 400
    return jsonify({"hint": hint})


# API: TicTacToe AI move + status
@app.route("/api/tictactoe", methods=["POST"])
def api_tictactoe():
    data = request.get_json() or {}
    board = data.get("board")
    player = data.get("player", "O")
    difficulty = data.get("difficulty", "hard")
    size = int(data.get("size", len(board)))

    ai = TicTacToeAI(size=size)
    t0 = time.perf_counter()
    move = ai.find_best_move(board, player, difficulty=difficulty)
    elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)

    # Check winner after applying AI move if one was made
    sim_board = [row[:] for row in board]
    if move:
        sim_board[move[0]][move[1]] = player
    winner, win_line = ai.check_winner_with_line(sim_board)

    return jsonify({
        "move": move,
        "nodes_evaluated": ai.nodes_evaluated,
        "time_ms": elapsed_ms,
        "winner": winner,
        "win_line": win_line,
    })


# API: Maze generate + solve
@app.route("/api/maze/generate", methods=["POST"])
def api_maze_generate():
    data = request.get_json() or {}
    rows = max(5, min(55, int(data.get("rows", 19))))
    cols = max(5, min(75, int(data.get("cols", 29))))
    style = data.get("style", "backtracker")
    maze = generate_maze(rows, cols, style=style)
    return jsonify({"maze": maze})


@app.route("/api/maze/solve", methods=["POST"])
def api_maze_solve():
    data = request.get_json() or {}
    maze = data.get("maze")
    algo = data.get("algo", "astar")
    t0 = time.perf_counter()
    result = solve_maze_with_steps(maze, algorithm=algo)
    result["time_ms"] = round((time.perf_counter() - t0) * 1000, 2)
    return jsonify(result)


# API: Hanoi
@app.route("/api/hanoi", methods=["POST"])
def api_hanoi():
    data = request.get_json() or {}
    n = max(1, min(8, int(data.get("disks", 3))))
    moves = hanoi_moves(n, "A", "C", "B")
    return jsonify({"moves": moves, "optimal_count": (2 ** n) - 1})


# API: 8-Puzzle generate + solve
@app.route("/api/eight-puzzle/generate", methods=["POST"])
def api_eight_puzzle_generate():
    data = request.get_json() or {}
    difficulty = data.get("difficulty", "medium")
    board = generate_eight_puzzle(difficulty=difficulty)
    return jsonify({"board": board, "difficulty": difficulty})


@app.route("/api/eight-puzzle/solve", methods=["POST"])
def api_eight_puzzle_solve():
    data = request.get_json() or {}
    board = data.get("board")
    t0 = time.perf_counter()
    result = solve_eight_puzzle(board)
    result["time_ms"] = round((time.perf_counter() - t0) * 1000, 2)
    if "error" in result:
        return jsonify(result), 400
    return jsonify(result)


if __name__ == "__main__":
    app.run(debug=True)
