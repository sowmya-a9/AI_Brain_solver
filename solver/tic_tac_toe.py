import math
import random


class TicTacToeAI:
    def __init__(self, size=3):
        self.size = int(size)
        self.nodes_evaluated = 0

    def check_winner_with_line(self, board):
        s = self.size
        b = board
        # rows
        for i in range(s):
            if b[i][0] != '' and all(b[i][j] == b[i][0] for j in range(s)):
                return b[i][0], [[i, j] for j in range(s)]
        # cols
        for i in range(s):
            if b[0][i] != '' and all(b[j][i] == b[0][i] for j in range(s)):
                return b[0][i], [[j, i] for j in range(s)]
        # main diagonal
        if b[0][0] != '' and all(b[i][i] == b[0][0] for i in range(s)):
            return b[0][0], [[i, i] for i in range(s)]
        # anti-diagonal
        if b[0][s - 1] != '' and all(b[i][s - 1 - i] == b[0][s - 1] for i in range(s)):
            return b[0][s - 1], [[i, s - 1 - i] for i in range(s)]
        # draw
        if all(b[i][j] != '' for i in range(s) for j in range(s)):
            return 'draw', []
        return None, []

    def check_winner(self, board):
        winner, _ = self.check_winner_with_line(board)
        return winner

    def available_moves(self, board):
        moves = []
        for i in range(self.size):
            for j in range(self.size):
                if board[i][j] == '':
                    moves.append((i, j))
        return moves

    def _heuristic(self, board, player):
        """Evaluate board for larger grids when depth limit is reached."""
        opponent = 'O' if player == 'X' else 'X'
        s = self.size
        lines = []
        for i in range(s):
            lines.append([board[i][j] for j in range(s)])
            lines.append([board[j][i] for j in range(s)])
        lines.append([board[i][i] for i in range(s)])
        lines.append([board[i][s - 1 - i] for i in range(s)])

        score = 0
        for line in lines:
            p_count = line.count(player)
            o_count = line.count(opponent)
            if p_count > 0 and o_count == 0:
                score += p_count * p_count
            elif o_count > 0 and p_count == 0:
                score -= o_count * o_count
        return score

    def minimax(self, board, depth, maximizing, player, alpha=-math.inf, beta=math.inf):
        self.nodes_evaluated += 1
        winner = self.check_winner(board)
        if winner == player:
            return 100 + depth, None
        elif winner and winner != 'draw':
            return -100 - depth, None
        elif winner == 'draw':
            return 0, None
        if depth == 0:
            return self._heuristic(board, player), None

        best_move = None
        if maximizing:
            max_eval = -math.inf
            for (r, c) in self.available_moves(board):
                board[r][c] = player
                eval_score, _ = self.minimax(board, depth - 1, False, player, alpha, beta)
                board[r][c] = ''
                if eval_score > max_eval:
                    max_eval = eval_score
                    best_move = (r, c)
                alpha = max(alpha, eval_score)
                if beta <= alpha:
                    break
            return max_eval, best_move
        else:
            min_eval = math.inf
            opponent = 'O' if player == 'X' else 'X'
            for (r, c) in self.available_moves(board):
                board[r][c] = opponent
                eval_score, _ = self.minimax(board, depth - 1, True, player, alpha, beta)
                board[r][c] = ''
                if eval_score < min_eval:
                    min_eval = eval_score
                    best_move = (r, c)
                beta = min(beta, eval_score)
                if beta <= alpha:
                    break
            return min_eval, best_move

    def find_best_move(self, board, player='X', difficulty='hard'):
        """
        Return best move [r, c] or None based on difficulty ('easy', 'medium', 'hard').
        """
        if len(board) != self.size:
            self.size = len(board)

        self.nodes_evaluated = 0
        moves = self.available_moves(board)
        if not moves:
            return None

        if difficulty == 'easy':
            r, c = random.choice(moves)
            self.nodes_evaluated = 1
            return [r, c]

        if difficulty == 'medium' and random.random() < 0.35:
            r, c = random.choice(moves)
            self.nodes_evaluated = 1
            return [r, c]

        # Immediate win check
        for r, c in moves:
            board[r][c] = player
            if self.check_winner(board) == player:
                board[r][c] = ''
                self.nodes_evaluated += 1
                return [r, c]
            board[r][c] = ''

        # Immediate block check
        opponent = 'O' if player == 'X' else 'X'
        for r, c in moves:
            board[r][c] = opponent
            if self.check_winner(board) == opponent:
                board[r][c] = ''
                self.nodes_evaluated += 1
                return [r, c]
            board[r][c] = ''

        # Center preference on empty/early 3x3 board for speed
        if self.size == 3 and len(moves) == 9:
            self.nodes_evaluated = 1
            return [1, 1]

        if self.size == 3:
            depth = 9
        elif self.size == 4:
            depth = 4
        else:
            depth = 3

        _, move = self.minimax(board, depth, True, player)
        if move:
            return [move[0], move[1]]

        r, c = random.choice(moves)
        return [r, c]
