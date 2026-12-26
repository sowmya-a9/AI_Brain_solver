import random

def generate_sudoku():
    base = 3
    side = base*base

    def pattern(r,c): return (base*(r%base)+r//base+c)%side
    def shuffle(s): return random.sample(s,len(s))

    rBase = range(base)
    rows  = [g*base + r for g in shuffle(rBase) for r in shuffle(rBase)]
    cols  = [g*base + c for g in shuffle(rBase) for c in shuffle(rBase)]
    nums  = shuffle(range(1,side+1))

    board = [[nums[pattern(r,c)] for c in cols] for r in rows]

    # remove some numbers to create puzzle
    squares = side*side
    empties = squares * 3//4
    for _ in range(empties):
        board[random.randrange(side)][random.randrange(side)] = 0
    return board
