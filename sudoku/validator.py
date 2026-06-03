"""
Validation helpers for Sudoku.

This module contains functions that check whether a number placement is
valid according to Sudoku rules (row, column, 3x3 box). Keeping validation
separate makes the generator and solver easier to test and maintain.
"""

SIZE = 9
EMPTY = 0

def is_safe(board, row, col, num):
	"""Return True if `num` can be placed at board[row][col].

	Checks the row, the column, and the 3x3 box for duplicates.
	"""
	# Check row and column
	for x in range(SIZE):
		if board[row][x] == num or board[x][col] == num:
			return False

	# Check 3x3 box
	start_row = row - row % 3
	start_col = col - col % 3
	for i in range(3):
		for j in range(3):
			if board[start_row + i][start_col + j] == num:
				return False
	return True

def is_valid_board(board):
	"""Quick sanity-check: ensure no duplicates in rows/cols/boxes for filled cells."""
	# Check rows
	for r in range(SIZE):
		seen = set()
		for c in range(SIZE):
			v = board[r][c]
			if v == EMPTY:
				continue
			if v in seen:
				return False
			seen.add(v)

	# Check columns
	for c in range(SIZE):
		seen = set()
		for r in range(SIZE):
			v = board[r][c]
			if v == EMPTY:
				continue
			if v in seen:
				return False
			seen.add(v)

	# Check 3x3 boxes
	for br in range(0, SIZE, 3):
		for bc in range(0, SIZE, 3):
			seen = set()
			for r in range(3):
				for c in range(3):
					v = board[br + r][bc + c]
					if v == EMPTY:
						continue
					if v in seen:
						return False
					seen.add(v)

	return True
def count_solutions(board, max_count=2):
    """Count the number of valid solutions for a puzzle. Stops after max_count.

    This function uses backtracking to find all ways to complete the puzzle.
    By default, it stops after finding 2 solutions, so we can quickly determine
    if a puzzle is valid (has exactly 1 solution) without exploring all solutions.

    Args:
        board: A 9x9 puzzle list (with 0 for empty cells).
        max_count: Stop counting after this many solutions are found (default 2).
                   Set to a higher value if you want an exact count, but that's slower.

    Returns:
        The number of solutions found (capped at max_count).
    """
    # We work on a copy to avoid modifying the original
    board = [row[:] for row in board]
    solutions = [0]  # Use a list so we can modify it in nested function

    def backtrack():
        # Early exit: if we already found max_count solutions, stop
        if solutions[0] >= max_count:
            return

        # Find the next empty cell
        for row in range(SIZE):
            for col in range(SIZE):
                if board[row][col] == EMPTY:
                    # Try each number 1-9
                    for num in range(1, SIZE + 1):
                        if is_safe(board, row, col, num):
                            board[row][col] = num
                            backtrack()
                            board[row][col] = EMPTY
                    return  # Backtrack: no valid number found for this cell

        # If we reach here, the board is complete: we found a solution
        solutions[0] += 1

    backtrack()
    return solutions[0]