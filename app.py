from flask import Flask, render_template, jsonify, request
from sudoku.generator import generate_puzzle, generate_puzzle_for_difficulty, clues_for_difficulty, SIZE

app = Flask(__name__)

# Keep a simple in-memory store for current puzzle and solution
CURRENT = {
    'puzzle': None,
    'solution': None,
    'hinted_cells': set()  # Track which cells have been given hints
}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/new')
def new_game():
    # Support either an explicit `clues` integer or a beginner-friendly
    # `difficulty` string: ?difficulty=easy|medium|hard
    difficulty = request.args.get('difficulty')
    clues_arg = request.args.get('clues')

    if difficulty:
        puzzle, solution = generate_puzzle_for_difficulty(difficulty)
    else:
        # If clues provided, prefer it; otherwise default to medium via generator
        if clues_arg is not None:
            try:
                clues = int(clues_arg)
            except ValueError:
                clues = clues_for_difficulty(None)
        else:
            clues = clues_for_difficulty(None)
        puzzle, solution = generate_puzzle(clues)
    CURRENT['puzzle'] = puzzle
    CURRENT['solution'] = solution
    CURRENT['hinted_cells'] = set()  # Reset hints for new game
    return jsonify({'puzzle': puzzle})

@app.route('/check', methods=['POST'])
def check_solution():
    data = request.json
    board = data.get('board')
    solution = CURRENT.get('solution')
    if solution is None:
        return jsonify({'error': 'No game in progress'}), 400
    incorrect = []
    for i in range(SIZE):
        for j in range(SIZE):
            if board[i][j] != solution[i][j]:
                incorrect.append([i, j])
    return jsonify({'incorrect': incorrect})

@app.route('/hint', methods=['POST'])
def get_hint():
    """Return a hint by filling one empty cell with its correct value.

    The hint endpoint finds the first empty cell (that hasn't been hinted yet)
    and returns its row, column, and the correct value from the solution.
    The cell is then marked as hinted so we don't repeat it.
    """
    data = request.json
    board = data.get('board')
    solution = CURRENT.get('solution')

    if solution is None:
        return jsonify({'error': 'No game in progress'}), 400

    # Find the first empty cell in the current board
    # that we haven't already hinted and that has a value in the solution
    for i in range(SIZE):
        for j in range(SIZE):
            # Check if cell is empty and hasn't been hinted yet
            if board[i][j] == 0 and (i, j) not in CURRENT['hinted_cells']:
                # Mark this cell as hinted
                CURRENT['hinted_cells'].add((i, j))
                # Return the row, col, and correct value from solution
                return jsonify({
                    'row': i,
                    'col': j,
                    'value': solution[i][j]
                })

    # If no empty cell found, return error
    return jsonify({'error': 'No more hints available'}), 400

if __name__ == '__main__':
    app.run(debug=True)