import { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import "./App.css";

function App() {
  const [repoUrl, setRepoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState([]);

  useEffect(() => {
  fetch("http://localhost:8000/api/history")
    .then((response) => response.json())
    .then((result) => setHistory(result))
    .catch(() => setHistory([]));
}, []);

  const analyzeRepository = async () => {
    setError("");
    setData(null);

    const match = repoUrl.match(
      /github\.com\/([^/]+)\/([^/#]+)/
    );

    if (!match) {
      setError("Please enter a valid GitHub repository URL.");
      return;
    }

    const owner = match[1];
    const repo = match[2].replace(".git", "");

    setLoading(true);

    try {
      const response = await fetch(
        `http://localhost:8000/api/analyze/${owner}/${repo}`
      );

      if (!response.ok) {
  if (response.status === 404) {
    throw new Error(
      "Repository not found. Please check the GitHub URL."
    );
  }

  if (response.status === 403) {
    throw new Error(
      "GitHub API rate limit reached. Please try again later."
    );
  }

  if (response.status === 401) {
    throw new Error(
      "GitHub authentication failed. Please check the API configuration."
    );
  }

  if (response.status >= 500) {
    throw new Error(
      "The analysis service is temporarily unavailable."
    );
  }

  throw new Error(
    "Unable to analyze repository. Please try again."
  );
}

      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">

      {/* Header */}
      <header className="header">
        <div className="logo">
          <div className="logo-icon">⌘</div>
          <span>CodeLens</span>
        </div>

        <div className="header-badge">
          GitHub Codebase Analyzer
        </div>
      </header>

      {/* Hero */}
      {!data && (
        <main className="hero">
          <div className="hero-badge">
            ✦ Analyze any public GitHub repository
          </div>

          <h1>
            Understand your
            <span> codebase </span>
            instantly.
          </h1>

          <p className="hero-text">
            Get repository statistics, language distribution,
            file insights and more from a single GitHub URL.
          </p>

          <div className="search-box">
            <span className="github-icon">◉</span>

            <input
              type="text"
              placeholder="https://github.com/facebook/react"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") analyzeRepository();
              }}
            />

            <button
              onClick={analyzeRepository}
              disabled={loading}
            >
              {loading ? "Analyzing..." : "Analyze →"}
            </button>
          </div>

          {error && (
            <p className="error-message">
              {error}
            </p>
          )}

          {loading && (
  <div className="loading-wrapper">
    <div className="loading-spinner"></div>
    <p className="loading-text">
      Analyzing repository structure and file statistics...
    </p>
  </div>
)}

          <div className="example">
  Try an example:
  <button
    onClick={() =>
      setRepoUrl("https://github.com/facebook/react")
    }
  >
    facebook/react
  </button>
</div>

{history.length > 0 && (
  <section className="history-section">
    <h2>Recent Analyses</h2>

    <div className="history-list">
      {history.slice(0, 5).map((item) => (
        <div className="history-card" key={item.id}>
          <div>
            <strong>
              {item.owner}/{item.repo}
            </strong>

            <p>
              ⭐ {item.stars?.toLocaleString()} &nbsp; • &nbsp;
              📁 {item.total_files?.toLocaleString()} files
            </p>
          </div>

          <button
            onClick={() =>
              setRepoUrl(
                `https://github.com/${item.owner}/${item.repo}`
              )
            }
          >
            Analyze
          </button>
        </div>
      ))}
    </div>
  </section>
)}
        </main>
      )}

      {/* Dashboard */}
      {data && (
        <main className="dashboard">

          <button
            className="back-button"
            onClick={() => setData(null)}
          >
            ← Analyze another repository
          </button>

          <section className="repo-header">

            <div>
              <div className="repo-label">
                GITHUB REPOSITORY
              </div>

              <h1>{data.repository.name}</h1>

              <p className="repo-full-name">
                {data.repository.full_name}
              </p>

              <p className="repo-description">
                {data.repository.description ||
                  "No repository description available."}
              </p>
            </div>

            <a
              className="github-link"
              href={data.repository.html_url}
              target="_blank"
              rel="noreferrer"
            >
              View on GitHub ↗
            </a>

          </section>

          {/* Stats */}
          <section className="stats-grid">

            <div className="stat-card">
              <span>⭐</span>
              <div>
                <p>Stars</p>
                <strong>
                  {data.repository.stars?.toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="stat-card">
              <span>🍴</span>
              <div>
                <p>Forks</p>
                <strong>
                  {data.repository.forks?.toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="stat-card">
              <span>📁</span>
              <div>
                <p>Total Files</p>
                <strong>
                  {data.statistics.total_files?.toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="stat-card">
              <span>📂</span>
              <div>
                <p>Directories</p>
                <strong>
                  {data.statistics.total_directories?.toLocaleString()}
                </strong>
              </div>
            </div>

          </section>
          {/* Language Chart */}
<section className="chart-panel">
  <div className="panel-header">
    <div>
      <h2>Codebase Composition</h2>
      <p>Distribution of files by type</p>
    </div>
    <span>03</span>
  </div>

  <div className="chart-container">
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={Object.entries(data.statistics.languages || {})
            .sort((a, b) => b[1] - a[1])
            .slice(0, 7)
            .map(([name, value]) => ({
              name,
              value,
            }))}
          cx="50%"
          cy="50%"
          innerRadius={75}
          outerRadius={115}
          paddingAngle={3}
          dataKey="value"
        >
          {Object.entries(data.statistics.languages || {})
            .sort((a, b) => b[1] - a[1])
            .slice(0, 7)
            .map((_, index) => (
              <Cell
                key={`cell-${index}`}
                fill={[
                  "#635bff",
                  "#8b5cf6",
                  "#06b6d4",
                  "#10b981",
                  "#f59e0b",
                  "#ef4444",
                  "#ec4899",
                ][index]}
              />
            ))}
        </Pie>

        <Tooltip />
      </PieChart>
    </ResponsiveContainer>
  </div>
</section>        
          {/* Analysis cards */}
          <section className="analysis-grid">

            <div className="panel">
              <div className="panel-header">
                <h2>Repository Overview</h2>
                <span>01</span>
              </div>

              <div className="overview-list">

                <div>
                  <span>Primary Language</span>
                  <strong>
                    {data.repository.language || "Unknown"}
                  </strong>
                </div>

                <div>
                  <span>Open Issues</span>
                  <strong>
                    {data.repository.open_issues?.toLocaleString()}
                  </strong>
                </div>

                <div>
                  <span>Default Branch</span>
                  <strong>
                    {data.repository.default_branch}
                  </strong>
                </div>

                <div>
                  <span>Repository Size</span>
                  <strong>
                    {(
                      data.statistics.total_size_bytes /
                      1024 /
                      1024
                    ).toFixed(2)} MB
                  </strong>
                </div>

              </div>
            </div>

            <div className="panel">
              <div className="panel-header">
                <h2>File Types</h2>
                <span>02</span>
              </div>

              <div className="language-list">
                {Object.entries(data.statistics.languages || {})
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 8)
                  .map(([extension, count]) => (
                    <div className="language-row" key={extension}>
                      <span>{extension}</span>

                      <div className="bar-container">
                        <div
                          className="bar"
                          style={{
                            width: `${Math.min(
                              count * 5,
                              100
                            )}%`,
                          }}
                        />
                      </div>

                      <strong>{count}</strong>
                    </div>
                  ))}
              </div>
            </div>

          </section>

{/* Largest Files */}
<section className="panel largest-files-panel">
  <div className="panel-header">
    <div>
      <h2>Largest Files</h2>
      <p>Files with the highest storage footprint</p>
    </div>
    <span>04</span>
  </div>

  <div className="largest-files-list">
    {(data.largest_files || []).slice(0, 10).map((file, index) => (
      <div className="file-row" key={file.path}>
        <div className="file-rank">
          {String(index + 1).padStart(2, "0")}
        </div>

        <div className="file-info">
          <strong>{file.path}</strong>
          <span>
            {file.size_bytes >= 1024 * 1024
              ? `${(file.size_bytes / 1024 / 1024).toFixed(2)} MB`
              : `${(file.size_bytes / 1024).toFixed(1)} KB`}
          </span>
        </div>

        <div className="file-size">
          {file.size_bytes.toLocaleString()} bytes
        </div>
      </div>
    ))}
  </div>
</section>

<div className="analyzed-note">
            ✓ Analysis completed successfully
          </div>

        </main>
            )}

      <footer className="footer">
        <div className="footer-brand">
          <strong>CodeLens</strong>
          <span>GitHub Codebase Analysis Platform</span>
        </div>

        <div className="footer-tech">
          React · JavaScript · FastAPI · Python · GitHub API
        </div>
      </footer>
    </div>
  );
}

export default App;
