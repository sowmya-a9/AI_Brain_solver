"""
hanoi_solver.py
-----------------
Module to compute the moves for Towers of Hanoi.
"""

def hanoi_moves(n, source='A', target='C', auxiliary='B'):
    """
    Generate a list of moves to solve the Towers of Hanoi problem.

    Args:
        n (int): Number of disks
        source (str): Name of source rod (default 'A')
        target (str): Name of target rod (default 'C')
        auxiliary (str): Name of auxiliary rod (default 'B')

    Returns:
        List[Tuple[str, str]]: List of moves as (from_rod, to_rod)
    """
    moves = []

    def solve(num_disks, from_rod, to_rod, aux_rod):
        if num_disks == 1:
            moves.append((from_rod, to_rod))
        else:
            solve(num_disks - 1, from_rod, aux_rod, to_rod)
            moves.append((from_rod, to_rod))
            solve(num_disks - 1, aux_rod, to_rod, from_rod)

    solve(n, source, target, auxiliary)
    return moves


# =========================
# Example usage for testing
# =========================
if __name__ == "__main__":
    num_disks = 3
    sequence = hanoi_moves(num_disks)
    print(f"Towers of Hanoi moves for {num_disks} disks:")
    for idx, move in enumerate(sequence, 1):
        print(f"Move {idx}: {move[0]} -> {move[1]}")
