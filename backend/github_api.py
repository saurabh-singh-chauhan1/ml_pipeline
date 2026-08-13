import os
import time
from collections import Counter

import httpx
from dotenv import load_dotenv

load_dotenv()

GITHUB_API_URL = "https://api.github.com"
GITHUB_TOKEN = os.getenv("GITHUB_TOKEN")

CACHE_TTL_SECONDS = 600

_cache = {}


def _get_cached(key):
    entry = _cache.get(key)

    if entry is None:
        return None

    cached_at, value = entry

    if time.time() - cached_at > CACHE_TTL_SECONDS:
        del _cache[key]
        return None

    return value


def _set_cached(key, value):
    _cache[key] = (time.time(), value)


def get_headers():
    headers = {
        "Accept": "application/vnd.github+json",
    }

    if GITHUB_TOKEN:
        headers["Authorization"] = f"Bearer {GITHUB_TOKEN}"

    return headers


async def get_repository(owner: str, repo: str):
    cache_key = f"repo:{owner}/{repo}"
    cached = _get_cached(cache_key)

    if cached is not None:
        return cached

    url = f"{GITHUB_API_URL}/repos/{owner}/{repo}"

    async with httpx.AsyncClient(follow_redirects=True) as client:
        response = await client.get(
            url,
            headers=get_headers(),
        )

    if response.status_code == 404:
        return None

    response.raise_for_status()

    data = response.json()
    _set_cached(cache_key, data)

    return data


async def analyze_repository(owner: str, repo: str):
    cache_key = f"analyze:{owner}/{repo}"
    cached = _get_cached(cache_key)

    if cached is not None:
        return cached

    repository = await get_repository(owner, repo)

    if repository is None:
        return None

    default_branch = repository["default_branch"]

    tree_url = (
        f"{GITHUB_API_URL}/repos/{owner}/{repo}"
        f"/git/trees/{default_branch}?recursive=1"
    )

    async with httpx.AsyncClient(follow_redirects=True) as client:
        response = await client.get(
            tree_url,
            headers=get_headers(),
        )

    response.raise_for_status()

    tree_data = response.json()

    files = [
        item
        for item in tree_data.get("tree", [])
        if item["type"] == "blob"
    ]

    directories = [
        item
        for item in tree_data.get("tree", [])
        if item["type"] == "tree"
    ]

    extension_counts = Counter()

    total_size = 0

    for file in files:
        path = file["path"]
        size = file.get("size", 0) or 0

        total_size += size

        if "." in path.split("/")[-1]:
            extension = "." + path.split(".")[-1].lower()
            extension_counts[extension] += 1
        else:
            extension_counts["Other"] += 1

    largest_files = sorted(
        files,
        key=lambda item: item.get("size", 0) or 0,
        reverse=True,
    )[:10]

    result = {
        "repository": {
            "name": repository["name"],
            "full_name": repository["full_name"],
            "description": repository["description"],
            "stars": repository["stargazers_count"],
            "forks": repository["forks_count"],
            "language": repository["language"],
            "open_issues": repository["open_issues_count"],
            "default_branch": default_branch,
            "url": repository["html_url"],
        },
        "statistics": {
            "total_files": len(files),
            "total_directories": len(directories),
            "total_size_bytes": total_size,
            "languages": dict(
                extension_counts.most_common(10)
            ),
        },
        "largest_files": [
            {
                "path": file["path"],
                "size_bytes": file.get("size", 0) or 0,
            }
            for file in largest_files
        ],
        "tree_truncated": tree_data.get("truncated", False),
    }

    _set_cached(cache_key, result)

    return result