"""
Simple `sudoku` package to hold generator and validator modules.

This package exposes the puzzle generation function at the package level
so other modules can import `from sudoku import generate_puzzle`.
"""

from .generator import generate_puzzle
from .generator import SIZE

__all__ = ["generate_puzzle", "SIZE"]
