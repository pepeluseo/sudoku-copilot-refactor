# Copilot Instructions for Sudoku Refactor Project

## Project Overview
This project is a refactor of a legacy Flask Sudoku application.

The goal is to modernize the codebase, improve maintainability, and add new gameplay features while keeping the code clean and modular.

## Code Style
- Use clean and readable Python code
- Follow PEP8 conventions
- Use descriptive variable and function names
- Prefer small reusable functions
- Add comments when logic is complex
- Avoid duplicated code
- Use modular architecture

## Flask Structure
- Keep routes clean and simple
- Separate game logic from Flask routes
- Use helper functions and utility modules when possible

## Frontend Requirements
- Responsive layout for desktop and mobile
- Support light mode and dark mode
- Use accessible colors and readable fonts
- Alternate colors for 3x3 Sudoku sections
- Keep UI modern and minimal

## Features Required
- Difficulty selector
- Sudoku puzzle generator
- Unique solution validation
- Hint system
- Timer
- Check solution button
- Top 10 leaderboard
- Local storage persistence
- Dark mode toggle
- Invalid move highlighting
- Completion message

## Testing
- Use pytest
- Add unit tests for game logic
- Keep tests simple and maintainable

## Copilot Guidelines
- Suggest modular refactors
- Explain complex suggestions clearly
- Prefer maintainable solutions over clever shortcuts
- Avoid unnecessary dependencies