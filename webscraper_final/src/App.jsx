import { useState } from "react";

const TABS = ["headings", "links", "images", "tables"];
const TAB_LABELS = { headings: "Headings", links: "Links", images: "Images", tables: "Tables" };
const TAB_ICONS = { headings: "H", links: "↗", images: "⬜", tables: "▦" };

const styles = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #f5f4f0; }

  .scraper-root {
    font-family: 'DM Mono', monospace;
    background: #f5f4f0;
    min-height: 100vh;
    padding: 2rem 1.5rem;
    color: #1a1a18;
    max-width: 860px;
    margin: 0 auto;
  }

  .scraper-header { margin-bottom: 2rem; border-bottom: 0.5px solid #d0cec4; padding-bottom: 1.25rem; }
  .scraper-title { font-family: 'Instrument Serif', serif; font-size: 30px; font-weight: 400; letter-spacing: -0.5px; color: #1a1a18; margin-bottom: 4px; }
  .scraper-subtitle { font-size: 11px; color: #888780; letter-spacing: 0.08em; text-transform: uppercase; }

  .url-row { display: flex; gap: 8px; margin-bottom: 1rem; }
  .url-input {
    flex: 1; height: 40px; padding: 0 12px;
    font-family: 'DM Mono', monospace; font-size: 13px;
    border: 0.5px solid #b4b2a9; border-radius: 8px;
    background: #fff; color: #1a1a18; outline: none; transition: border-color 0.15s;
  }
  .url-input:focus { border-color: #5f5e5a; box-shadow: 0 0 0 2px rgba(0,0,0,0.06); }
  .scrape-btn {
    height: 40px; padding: 0 20px;
    font-family: 'DM Mono', monospace; font-size: 12px; font-weight: 500; letter-spacing: 0.05em;
    background: #1a1a18; color: #f5f4f0;
    border: none; border-radius: 8px; cursor: pointer; transition: opacity 0.15s; white-space: nowrap;
  }
  .scrape-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .scrape-btn:not(:disabled):hover { opacity: 0.8; }

  .options-row { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 1.25rem; }
  .option-chip {
    display: flex; align-items: center; gap: 6px;
    height: 28px; padding: 0 10px;
    border: 0.5px solid #b4b2a9; border-radius: 999px;
    background: #fff; font-family: 'DM Mono', monospace; font-size: 11px;
    cursor: pointer; color: #5f5e5a; transition: all 0.12s; user-select: none;
  }
  .option-chip.active { background: #1a1a18; color: #f5f4f0; border-color: #1a1a18; }

  .status-bar {
    display: flex; align-items: center; gap: 8px;
    padding: 10px 14px; border-radius: 8px; font-size: 12px; margin-bottom: 1.25rem;
    border: 0.5px solid transparent;
  }
  .status-bar.loading { background: #e6f1fb; color: #185fa5; border-color: #b5d4f4; }
  .status-bar.error { background: #fcebeb; color: #a32d2d; border-color: #f7c1c1; }
  .status-bar.success { background: #eaf3de; color: #3b6d11; border-color: #c0dd97; }
  .status-bar.demo { background: #faeeda; color: #854f0b; border-color: #fac775; }

  .dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; flex-shrink: 0; animation: pulse 1.2s ease-in-out infinite; }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }

  .tabs { display: flex; border-bottom: 0.5px solid #d0cec4; margin-bottom: 1.25rem; }
  .tab-btn {
    padding: 8px 14px; font-family: 'DM Mono', monospace; font-size: 12px;
    background: none; border: none; border-bottom: 2px solid transparent;
    cursor: pointer; color: #888780;
    display: flex; align-items: center; gap: 6px; transition: color 0.12s; margin-bottom: -1px;
  }
  .tab-btn.active { color: #1a1a18; border-bottom-color: #1a1a18; }
  .tab-count { font-size: 10px; padding: 1px 6px; border-radius: 999px; background: #e8e7e2; color: #888780; }
  .tab-count.has-data { background: #1a1a18; color: #f5f4f0; }

  .results-panel { background: #fff; border: 0.5px solid #d0cec4; border-radius: 12px; overflow: hidden; margin-bottom: 2rem; }
  .empty-state { padding: 3rem 1.5rem; text-align: center; color: #b4b2a9; font-size: 12px; letter-spacing: 0.05em; }

  .result-item {
    padding: 10px 16px; border-bottom: 0.5px solid #e8e7e2; font-size: 12px;
    display: flex; align-items: flex-start; gap: 12px; transition: background 0.1s;
  }
  .result-item:last-child { border-bottom: none; }
  .result-item:hover { background: #fafaf8; }
  .result-tag { font-size: 10px; font-weight: 500; padding: 2px 6px; border-radius: 4px; background: #f1efe8; color: #5f5e5a; flex-shrink: 0; margin-top: 1px; min-width: 28px; text-align: center; }
  .result-text { color: #1a1a18; line-height: 1.5; word-break: break-word; flex: 1; }
  .result-link { color: #185fa5; text-decoration: none; word-break: break-all; }
  .result-link:hover { text-decoration: underline; }

  .result-img-wrap { display: flex; align-items: center; gap: 10px; flex: 1; flex-wrap: wrap; }
  .result-img { width: 40px; height: 40px; object-fit: cover; border-radius: 4px; border: 0.5px solid #e8e7e2; flex-shrink: 0; }
  .result-img-src { color: #888780; font-size: 11px; flex: 1; word-break: break-all; }

  .table-wrap { width: 100%; overflow-x: auto; }
  .scraped-table { width: 100%; border-collapse: collapse; font-size: 11px; }
  .scraped-table th { padding: 6px 10px; text-align: left; background: #f5f4f0; color: #5f5e5a; border-bottom: 0.5px solid #e8e7e2; font-weight: 500; white-space: nowrap; }
  .scraped-table td { padding: 6px 10px; border-bottom: 0.5px solid #e8e7e2; color: #1a1a18; vertical-align: top; }
  .scraped-table tr:last-child td { border-bottom: none; }
  .table-block { padding: 12px 16px; border-bottom: 0.5px solid #e8e7e2; }
  .table-block:last-child { border-bottom: none; }
  .table-label { font-size: 10px; color: #b4b2a9; margin-bottom: 8px; letter-spacing: 0.05em; text-transform: uppercase; }

  .info-note { font-size: 11px; color: #888780; padding: 10px 14px; border: 0.5px solid #d0cec4; border-radius: 8px; margin-bottom: 1.25rem; line-height: 1.7; }
  .info-note code { background: #f1efe8; padding: 1px 4px; border-radius: 3px; font-family: 'DM Mono', monospace; }
`;

function parseMockData(url) {
  const domain = url.replace(/https?:\/\//, '').split('/')[0];
  return {
    headings: [
      { level: 'h1', text: `Welcome to ${domain}` },
      { level: 'h2', text: 'About this website' },
      { level: 'h2', text: 'Featured content' },
      { level: 'h3', text: 'Latest updates' },
      { level: 'h3', text: 'Quick links' },
    ],
    links: [`https://${domain}/about`, `https://${domain}/contact`, `https://${domain}/blog`, `https://${domain}/privacy`],
    images: [
      { src: 'https://picsum.photos/seed/aa/200', alt: 'Hero image' },
      { src: 'https://picsum.photos/seed/bb/200', alt: 'Banner' },
      { src: 'https://picsum.photos/seed/cc/200', alt: 'Thumbnail' },
    ],
    tables: [[['Name', 'Value', 'Description'], ['Alpha', '100', 'First item'], ['Beta', '200', 'Second item'], ['Gamma', '300', 'Third item']]],
  };
}

export default function App() {
  const [url, setUrl] = useState('https://example.com');
  const [activeOptions, setActiveOptions] = useState({ headings: true, links: true, images: true, tables: true });
  const [activeTab, setActiveTab] = useState('headings');
  const [status, setStatus] = useState(null);
  const [data, setData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const toggleOption = (key) => setActiveOptions(prev => ({ ...prev, [key]: !prev[key] }));

  const handleScrape = async () => {
    if (!url.trim()) return;
    setStatus('loading');
    setData(null);
    setErrorMsg('');
    try {
      const res = await fetch('/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), options: activeOptions }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `Server error ${res.status}`);
      setData(json.data);
      setStatus('success');
    } catch (err) {
      if (err.message.includes('fetch') || err.message.includes('Failed to fetch')) {
        setData(parseMockData(url));
        setStatus('demo');
      } else {
        setErrorMsg(err.message);
        setStatus('error');
      }
    }
  };

  const count = (key) => (!data || !data[key]) ? 0 : data[key].length;

  const renderResults = () => {
    if (!data) return <div className="empty-state">— enter a URL and hit Scrape —</div>;
    const d = data[activeTab];
    if (!d || d.length === 0) return <div className="empty-state">— nothing found —</div>;

    if (activeTab === 'headings') return d.map((h, i) => (
      <div key={i} className="result-item">
        <span className="result-tag">{h.level}</span>
        <span className="result-text">{h.text}</span>
      </div>
    ));

    if (activeTab === 'links') return d.map((link, i) => (
      <div key={i} className="result-item">
        <span className="result-tag">{i + 1}</span>
        <a href={link} target="_blank" rel="noreferrer" className="result-link result-text">{link}</a>
      </div>
    ));

    if (activeTab === 'images') return d.map((img, i) => (
      <div key={i} className="result-item">
        <span className="result-tag">{i + 1}</span>
        <div className="result-img-wrap">
          <img src={img.src} alt={img.alt} className="result-img" onError={e => e.target.style.display = 'none'} />
          <span className="result-img-src">{img.alt && <strong>{img.alt}</strong>}{img.alt ? ' — ' : ''}{img.src}</span>
        </div>
      </div>
    ));

    if (activeTab === 'tables') return d.map((table, ti) => (
      <div key={ti} className="table-block">
        <div className="table-label">Table {ti + 1} — {table.length} rows</div>
        <div className="table-wrap">
          <table className="scraped-table">
            <thead><tr>{(table[0] || []).map((cell, ci) => <th key={ci}>{cell}</th>)}</tr></thead>
            <tbody>{table.slice(1).map((row, ri) => <tr key={ri}>{row.map((cell, ci) => <td key={ci}>{cell}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </div>
    ));
  };

  return (
    <>
      <style>{styles}</style>
      <div className="scraper-root">
        <div className="scraper-header">
          <h1 className="scraper-title">Web Scraper</h1>
          <p className="scraper-subtitle">Puppeteer · Node.js + React + Vite</p>
        </div>

        <div className="info-note">
          Just run <code>npm install</code> then <code>npm start</code> — both the backend and UI start together.
        </div>

        <div className="url-row">
          <input
            className="url-input"
            value={url}
            onChange={e => setUrl(e.target.value)}
            placeholder="https://example.com"
            onKeyDown={e => e.key === 'Enter' && handleScrape()}
          />
          <button className="scrape-btn" onClick={handleScrape} disabled={status === 'loading'}>
            {status === 'loading' ? 'Scraping...' : 'Scrape ↗'}
          </button>
        </div>

        <div className="options-row">
          {TABS.map(key => (
            <button key={key} className={`option-chip${activeOptions[key] ? ' active' : ''}`} onClick={() => toggleOption(key)}>
              <span style={{ fontSize: '10px', fontWeight: 500 }}>{TAB_ICONS[key]}</span>
              {TAB_LABELS[key]}
            </button>
          ))}
        </div>

        {status === 'loading' && <div className="status-bar loading"><div className="dot" /> Fetching page via Puppeteer...</div>}
        {status === 'error' && <div className="status-bar error">Error: {errorMsg}</div>}
        {status === 'success' && <div className="status-bar success">Scraped successfully — {Object.values(data).flat().length} items found</div>}
        {status === 'demo' && <div className="status-bar demo"><div className="dot" /> Backend not detected — showing demo data. Run npm start to enable real scraping.</div>}

        <div className="tabs">
          {TABS.map(key => (
            <button key={key} className={`tab-btn${activeTab === key ? ' active' : ''}`} onClick={() => setActiveTab(key)}>
              {TAB_LABELS[key]}
              <span className={`tab-count${count(key) > 0 ? ' has-data' : ''}`}>{count(key)}</span>
            </button>
          ))}
        </div>

        <div className="results-panel">
          {renderResults()}
        </div>
      </div>
    </>
  );
}
