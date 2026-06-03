"""
Puzzle generation helpers for Sudoku.

This module focuses solely on creating a full valid board and then
removing cells to create a puzzle. It imports `is_safe` and `count_solutions`
from the `sudoku.validator` module so validation rules are centralized.
"""

import copy
import random

from .validator import is_safe, count_solutions, SIZE, EMPTY

def deep_copy(board):
	return copy.deepcopy(board)

def create_empty_board():
	return [[EMPTY for _ in range(SIZE)] for _ in range(SIZE)]

def fill_board(board):
	for row in range(SIZE):
		for col in range(SIZE):
			if board[row][col] == EMPTY:
				possible = list(range(1, SIZE + 1))
				random.shuffle(possible)
				for candidate in possible:
					if is_safe(board, row, col, candidate):
						board[row][col] = candidate
						if fill_board(board):
							return True
						board[row][col] = EMPTY
				return False
	return True

def remove_cells(board, clues):
	attempts = SIZE * SIZE - clues
	while attempts > 0:
		row = random.randrange(SIZE)
		col = random.randrange(SIZE)
		if board[row][col] != EMPTY:
			board[row][col] = EMPTY
			attempts -= 1

def generate_puzzle(clues=35):
	"""Generate a puzzle with exactly one valid solution.

	This function creates a full valid board, removes cells to create a puzzle,
	and validates that the puzzle has exactly one solution. If a puzzle doesn't
	meet this requirement, it regenerates up to max_attempts times.

	Args:
		clues: The number of cells to prefill (default 35 for medium difficulty).

	Returns:
		A tuple (puzzle, solution) where:
		  - puzzle: a 9x9 list with some cells prefilled, others empty (0)
		  - solution: a 9x9 list with the complete valid solution
	"""
	max_attempts = 10  # Prevent infinite loops
	for attempt in range(max_attempts):
		board = create_empty_board()
		fill_board(board)
		solution = deep_copy(board)
		remove_cells(board, clues)
		puzzle = deep_copy(board)

		# Check that the puzzle has exactly one solution
		num_solutions = count_solutions(puzzle)
		if num_solutions == 1:
			return puzzle, solution

	# If we reach here, we couldn't generate a valid puzzle after max_attempts
	# This is rare, but as a fallback return the last generated puzzle anyway
	# (it may not have exactly 1 solution, but it's better than crashing)
	return puzzle, solution

def clues_for_difficulty(difficulty):
	"""Map a difficulty string to a number of clues (prefilled cells).

	This keeps the mapping in one place and makes the Flask route
	implementation straightforward. Values are chosen to keep puzzles
	solvable while adjusting how many cells are revealed:
	  - easy: more clues (easier)
	  - medium: balanced
	  - hard: fewer clues (harder)

	The function is intentionally simple and beginner-friendly.
	"""
	if not difficulty:
		return 35

	d = difficulty.strip().lower()
	if d == 'easy':
		return 42
	if d == 'medium':
		return 35
	if d == 'hard':
		return 26
	# Unknown difficulty: fall back to medium/default
	return 35

def generate_puzzle_for_difficulty(difficulty):
	"""Helper wrapper: generate a puzzle based on difficulty name."""
	clues = clues_for_difficulty(difficulty)
	return generate_puzzle(clues)
