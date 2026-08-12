# CodeLens — GitHub Codebase Analyzer

CodeLens is a web-based GitHub codebase analysis platform that analyzes public GitHub repositories and presents useful repository statistics and codebase insights through an interactive dashboard.

## Features

- Analyze public GitHub repositories using their URL
- Display repository stars, forks and open issues
- Show total files and directories
- Calculate repository size
- Display file-type distribution
- Visualize codebase composition using an interactive chart
- Identify the largest files in a repository
- Provide a direct link to the analyzed GitHub repository
- Handle invalid repositories and API errors
- Responsive dashboard interface

## Tech Stack

### Frontend
- React
- JavaScript
- CSS
- Recharts

### Backend
- Python
- FastAPI
- HTTPX

### API
- GitHub REST API

## How It Works

1. The user enters a public GitHub repository URL.
2. The frontend extracts the repository owner and repository name.
3. The frontend sends a request to the FastAPI backend.
4. The backend communicates with the GitHub REST API.
5. Repository metadata and file-tree information are collected.
6. The backend calculates codebase statistics such as file count, directory count, repository size and file-type distribution.
7. The processed data is returned to the React frontend.
8. The frontend displays the results through an interactive dashboard.

## Project Structure

```text
github-codebase-analysis/
│
├── backend/
│   ├── main.py
│   ├── github_api.py
│   ├── .env
│   └── venv/
│
├── frontend/
│   ├── src/
│   ├── package.json
│   └── ...
│
├── .gitignore
└── README.md