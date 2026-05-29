import { useState, useEffect, useRef } from "react";

// ── THEME ─────────────────────────────────────────────────────────────────────
const LIGHT = {
  bg: '#f5f4f0', surface: '#fff', border: '#d0cec4', borderSub: '#e8e7e2',
  text: '#1a1a18', textSub: '#5f5e5a', textMuted: '#888780', textTiny: '#b4b2a9',
  accent: '#1a1a18', accentFg: '#f5f4f0', tag: '#f1efe8', tagText: '#5f5e5a',
  success: '#eaf3de', successBorder: '#c0dd97', successText: '#3b6d11',
  error: '#fcebeb', errorBorder: '#f7c1c1', errorText: '#a32d2d',
  info: '#e6f1fb', infoBorder: '#b5d4f4', infoText: '#185fa5',
  warn: '#faeeda', warnBorder: '#fac775', warnText: '#854f0b',
  link: '#185fa5', progressBg: '#e8e7e2', progressFill: '#1a1a18',
};
const DARK = {
  bg: '#141413', surface: '#1e1e1c', border: '#2e2e2c', borderSub: '#2a2a28',
  text: '#f0ede8', textSub: '#a09d98', textMuted: '#6a6762', textTiny: '#4a4845',
  accent: '#f0ede8', accentFg: '#141413', tag: '#2a2a28', tagText: '#a09d98',
  success: '#1a2e14', successBorder: '#2a5020', successText: '#7cc95a',
  error: '#2e1414', errorBorder: '#5a2020', errorText: '#f07070',
  info: '#141e2e', infoBorder: '#203050', infoText: '#70a8f0',
  warn: '#2e2014', warnBorder: '#504020', warnText: '#f0b850',
  link: '#70a8f0', progressBg: '#2e2e2c', progressFill: '#f0ede8',
};

const TABS = ['headings', 'links', 'images', 'tables', 'text'];
const TAB_LABELS = { headings: 'Headings', links: 'Links', images: 'Images', tables: 'Tables', text: 'Text' };

const Icons = {
  headings: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>,
  links: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>,
  images: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>,
  tables: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/></svg>,
  text: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M4 7V4h16v3M9 20h6M12 4v16"/></svg>,
  scrape: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>,
  loading: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>,
  copy: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
  moon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
  sun: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
  crawl: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>,
};

// ── GLOBAL STYLES ─────────────────────────────────────────────────────────────
const makeStyles = (t) => `
  @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: ${t.bg}; }
  .app-wrap { background: ${t.bg}; min-height: 100vh; }
  .mode-bar { display: flex; align-items: center; gap: 8px; padding: 1rem 1.5rem 0; max-width: 1100px; margin: 0 auto; }
  .mode-btn { font-family: 'DM Mono', monospace; font-size: 12px; padding: 6px 16px; border: 0.5px solid ${t.border}; border-radius: 8px; cursor: pointer; background: ${t.surface}; color: ${t.textSub}; transition: all 0.12s; }
  .mode-btn.active { background: ${t.accent}; color: ${t.accentFg}; border-color: ${t.accent}; }
  .theme-btn { margin-left: auto; display: flex; align-items: center; gap: 6px; font-family: 'DM Mono', monospace; font-size: 11px; padding: 6px 12px; border: 0.5px solid ${t.border}; border-radius: 8px; cursor: pointer; background: ${t.surface}; color: ${t.textSub}; }

  .scraper-root { font-family: 'DM Mono', monospace; background: ${t.bg}; min-height: 100vh; padding: 2rem 1.5rem; color: ${t.text}; max-width: 860px; margin: 0 auto; }
  .scraper-header { margin-bottom: 2rem; border-bottom: 0.5px solid ${t.border}; padding-bottom: 1.25rem; }
  .scraper-title { font-family: 'Instrument Serif', serif; font-size: 30px; font-weight: 400; letter-spacing: -0.5px; color: ${t.text}; margin-bottom: 4px; }
  .scraper-subtitle { font-size: 11px; color: ${t.textMuted}; letter-spacing: 0.08em; text-transform: uppercase; }

  .url-row { display: flex; gap: 8px; margin-bottom: 1rem; }
  .url-input { flex: 1; height: 40px; padding: 0 12px; font-family: 'DM Mono', monospace; font-size: 13px; border: 0.5px solid ${t.border}; border-radius: 8px; background: ${t.surface}; color: ${t.text}; outline: none; transition: border-color 0.15s; }
  .url-input:focus { border-color: ${t.textSub}; }
  .scrape-btn { height: 40px; padding: 0 20px; font-family: 'DM Mono', monospace; font-size: 12px; font-weight: 500; background: ${t.accent}; color: ${t.accentFg}; border: none; border-radius: 8px; cursor: pointer; display: flex; align-items: center; gap: 6px; white-space: nowrap; }
  .scrape-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .scrape-btn:not(:disabled):hover { opacity: 0.8; }

  .options-row { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 1.25rem; }
  .option-chip { display: flex; align-items: center; gap: 6px; height: 28px; padding: 0 10px; border: 0.5px solid ${t.border}; border-radius: 999px; background: ${t.surface}; font-family: 'DM Mono', monospace; font-size: 11px; cursor: pointer; color: ${t.textSub}; transition: all 0.12s; user-select: none; }
  .option-chip.active { background: ${t.accent}; color: ${t.accentFg}; border-color: ${t.accent}; }

  .status-bar { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-radius: 8px; font-size: 12px; margin-bottom: 1.25rem; border: 0.5px solid transparent; }
  .status-bar.loading { background: ${t.info}; color: ${t.infoText}; border-color: ${t.infoBorder}; }
  .status-bar.error { background: ${t.error}; color: ${t.errorText}; border-color: ${t.errorBorder}; }
  .status-bar.success { background: ${t.success}; color: ${t.successText}; border-color: ${t.successBorder}; }

  .tabs { display: flex; border-bottom: 0.5px solid ${t.border}; margin-bottom: 1.25rem; }
  .tab-btn { padding: 8px 14px; font-family: 'DM Mono', monospace; font-size: 12px; background: none; border: none; border-bottom: 2px solid transparent; cursor: pointer; color: ${t.textMuted}; display: flex; align-items: center; gap: 6px; transition: color 0.12s; margin-bottom: -1px; }
  .tab-btn.active { color: ${t.text}; border-bottom-color: ${t.text}; }
  .tab-count { font-size: 10px; padding: 1px 6px; border-radius: 999px; background: ${t.tag}; color: ${t.textMuted}; }
  .tab-count.has-data { background: ${t.accent}; color: ${t.accentFg}; }

  .results-panel { background: ${t.surface}; border: 0.5px solid ${t.border}; border-radius: 12px; overflow: hidden; margin-bottom: 2rem; }
  .empty-state { padding: 3rem 1.5rem; text-align: center; color: ${t.textTiny}; font-size: 12px; letter-spacing: 0.05em; }

  .result-item { padding: 10px 16px; border-bottom: 0.5px solid ${t.borderSub}; font-size: 12px; display: flex; align-items: flex-start; gap: 12px; }
  .result-item:last-child { border-bottom: none; }
  .result-item:hover { background: ${t.bg}; }
  .result-tag { font-size: 10px; font-weight: 500; padding: 2px 6px; border-radius: 4px; background: ${t.tag}; color: ${t.tagText}; flex-shrink: 0; margin-top: 1px; min-width: 28px; text-align: center; }
  .result-text { color: ${t.text}; line-height: 1.5; word-break: break-word; flex: 1; }
  .result-link { color: ${t.link}; text-decoration: none; word-break: break-all; }
  .result-link:hover { text-decoration: underline; }
  .result-img-wrap { display: flex; align-items: center; gap: 10px; flex: 1; flex-wrap: wrap; }
  .result-img { width: 40px; height: 40px; object-fit: cover; border-radius: 4px; border: 0.5px solid ${t.borderSub}; }
  .result-img-src { color: ${t.textMuted}; font-size: 11px; flex: 1; word-break: break-all; }

  .table-wrap { width: 100%; overflow-x: auto; }
  .scraped-table { width: 100%; border-collapse: collapse; font-size: 11px; }
  .scraped-table th { padding: 6px 10px; text-align: left; background: ${t.bg}; color: ${t.textSub}; border-bottom: 0.5px solid ${t.borderSub}; font-weight: 500; }
  .scraped-table td { padding: 6px 10px; border-bottom: 0.5px solid ${t.borderSub}; color: ${t.text}; vertical-align: top; }
  .scraped-table tr:last-child td { border-bottom: none; }
  .table-block { padding: 12px 16px; border-bottom: 0.5px solid ${t.borderSub}; }
  .table-block:last-child { border-bottom: none; }
  .table-label { font-size: 10px; color: ${t.textTiny}; margin-bottom: 8px; letter-spacing: 0.05em; text-transform: uppercase; }

  .text-toolbar { display: flex; align-items: center; justify-content: space-between; padding: 10px 16px; border-bottom: 0.5px solid ${t.borderSub}; }
  .text-meta { font-size: 11px; color: ${t.textMuted}; }
  .copy-btn { display: flex; align-items: center; gap: 5px; font-family: 'DM Mono', monospace; font-size: 11px; padding: 4px 10px; border-radius: 6px; border: 0.5px solid ${t.border}; background: ${t.bg}; cursor: pointer; color: ${t.textSub}; }
  .copy-btn:hover { background: ${t.accent}; color: ${t.accentFg}; border-color: ${t.accent}; }
  .text-content { padding: 16px; font-size: 12px; line-height: 1.8; color: ${t.text}; white-space: pre-wrap; word-break: break-word; max-height: 600px; overflow-y: auto; }
  .text-content::-webkit-scrollbar { width: 4px; }
  .text-content::-webkit-scrollbar-thumb { background: ${t.border}; border-radius: 2px; }

  .info-note { font-size: 11px; color: ${t.textMuted}; padding: 10px 14px; border: 0.5px solid ${t.border}; border-radius: 8px; margin-bottom: 1.25rem; line-height: 1.7; }
  .info-note code { background: ${t.tag}; padding: 1px 4px; border-radius: 3px; font-family: 'DM Mono', monospace; }

  .spin { animation: spin 0.8s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* ── CRAWLER ── */
  .crawl-root { font-family: 'DM Mono', monospace; background: ${t.bg}; min-height: 100vh; padding: 2rem 1.5rem; color: ${t.text}; max-width: 1100px; margin: 0 auto; }
  .crawl-row { display: flex; gap: 8px; margin-bottom: 1rem; flex-wrap: wrap; align-items: center; }
  .crawl-input { flex: 1; min-width: 200px; height: 40px; padding: 0 12px; font-family: 'DM Mono', monospace; font-size: 13px; border: 0.5px solid ${t.border}; border-radius: 8px; background: ${t.surface}; color: ${t.text}; outline: none; }
  .crawl-input:focus { border-color: ${t.textSub}; }
  .num-input { width: 80px; height: 40px; padding: 0 10px; font-family: 'DM Mono', monospace; font-size: 13px; border: 0.5px solid ${t.border}; border-radius: 8px; background: ${t.surface}; color: ${t.text}; outline: none; text-align: center; }
  .crawl-btn { height: 40px; padding: 0 18px; font-family: 'DM Mono', monospace; font-size: 12px; font-weight: 500; background: ${t.accent}; color: ${t.accentFg}; border: none; border-radius: 8px; cursor: pointer; display: flex; align-items: center; gap: 6px; white-space: nowrap; transition: opacity 0.12s; }
  .crawl-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .crawl-btn:not(:disabled):hover { opacity: 0.8; }
  .label-hint { font-size: 11px; color: ${t.textMuted}; white-space: nowrap; }

  /* Progress bar */
  .progress-wrap { margin-bottom: 1rem; }
  .progress-header { display: flex; justify-content: space-between; font-size: 11px; color: ${t.textMuted}; margin-bottom: 6px; }
  .progress-track { height: 6px; background: ${t.progressBg}; border-radius: 999px; overflow: hidden; }
  .progress-fill { height: 100%; background: ${t.progressFill}; border-radius: 999px; transition: width 0.3s ease; }

  /* Live log */
  .live-log { background: ${t.surface}; border: 0.5px solid ${t.border}; border-radius: 8px; padding: 10px 14px; font-size: 11px; color: ${t.textMuted}; margin-bottom: 1rem; max-height: 80px; overflow-y: auto; font-family: 'DM Mono', monospace; line-height: 1.8; }
  .live-log::-webkit-scrollbar { width: 3px; }
  .live-log::-webkit-scrollbar-thumb { background: ${t.border}; border-radius: 2px; }

  /* Crawl layout */
  .crawl-layout { display: grid; grid-template-columns: 260px 1fr; gap: 16px; }
  .crawl-sidebar { background: ${t.surface}; border: 0.5px solid ${t.border}; border-radius: 12px; overflow: hidden; max-height: 70vh; overflow-y: auto; }
  .crawl-sidebar::-webkit-scrollbar { width: 4px; }
  .crawl-sidebar::-webkit-scrollbar-thumb { background: ${t.border}; border-radius: 2px; }
  .sidebar-item { padding: 10px 12px; border-bottom: 0.5px solid ${t.borderSub}; cursor: pointer; font-size: 11px; line-height: 1.4; transition: background 0.1s; }
  .sidebar-item:hover { background: ${t.bg}; }
  .sidebar-item.active { background: ${t.accent}; color: ${t.accentFg}; }
  .sidebar-item.failed { color: ${t.errorText}; }
  .sidebar-url { word-break: break-all; margin-bottom: 3px; }
  .sidebar-meta { font-size: 10px; opacity: 0.6; }
  .crawl-main { background: ${t.surface}; border: 0.5px solid ${t.border}; border-radius: 12px; overflow: hidden; }
  .crawl-page-header { padding: 12px 16px; border-bottom: 0.5px solid ${t.borderSub}; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .crawl-page-url { font-size: 11px; color: ${t.link}; word-break: break-all; flex: 1; }
  .crawl-page-body { padding: 16px; max-height: 65vh; overflow-y: auto; }
  .crawl-page-body::-webkit-scrollbar { width: 4px; }
  .crawl-page-body::-webkit-scrollbar-thumb { background: ${t.border}; border-radius: 2px; }
  .crawl-section-title { font-size: 10px; color: ${t.textMuted}; text-transform: uppercase; letter-spacing: 0.08em; margin: 12px 0 6px; }
  .crawl-heading-item { display: flex; gap: 8px; font-size: 12px; padding: 4px 0; border-bottom: 0.5px solid ${t.borderSub}; }
  .crawl-text-block { font-size: 12px; line-height: 1.8; color: ${t.text}; white-space: pre-wrap; word-break: break-word; }
  .crawl-summary { display: flex; gap: 16px; flex-wrap: wrap; font-size: 11px; color: ${t.textSub}; padding: 10px 14px; background: ${t.success}; border: 0.5px solid ${t.successBorder}; border-radius: 8px; margin-bottom: 1rem; }
  .crawl-summary b { color: ${t.text}; }
  .save-banner { font-size: 12px; background: ${t.warn}; border: 0.5px solid ${t.warnBorder}; color: ${t.warnText}; border-radius: 8px; padding: 10px 14px; margin-bottom: 1rem; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
  .sm-btn { height: 28px; padding: 0 12px; font-family: 'DM Mono', monospace; font-size: 11px; border: none; border-radius: 6px; cursor: pointer; color: #fff; }
`;

// ── SCRAPER ───────────────────────────────────────────────────────────────────
function ScraperMode({ t }) {
  const [url, setUrl] = useState('https://example.com');
  const [activeOptions, setActiveOptions] = useState({ headings: true, links: true, images: true, tables: true, text: true });
  const [activeTab, setActiveTab] = useState('headings');
  const [status, setStatus] = useState(null);
  const [data, setData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const toggleOption = (key) => setActiveOptions(prev => ({ ...prev, [key]: !prev[key] }));

  const handleScrape = async () => {
    if (!url.trim()) return;
    setStatus('loading'); setData(null); setErrorMsg('');
    try {
      const res = await fetch('/scrape', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), options: activeOptions }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `Server error ${res.status}`);
      setData(json.data); setStatus('success');
    } catch (err) {
      setErrorMsg(err.message); setStatus('error');
    }
  };

  const count = (key) => !data || !data[key] ? 0 : data[key].length || (data[key] ? 1 : 0);
  const totalItems = data ? TABS.reduce((s, k) => s + (data[k]?.length || 0), 0) : 0;

  const renderResults = () => {
    if (!data) return <div className="empty-state">— enter a URL and hit Scrape —</div>;
    const d = data[activeTab];

    if (activeTab === 'text') {
      if (!d) return <div className="empty-state">— no text found —</div>;
      return <>
        <div className="text-toolbar">
          <span className="text-meta">{d.split(/\s+/).filter(Boolean).length.toLocaleString()} words</span>
          <button className="copy-btn" onClick={() => { navigator.clipboard.writeText(d); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>{Icons.copy} {copied ? 'Copied!' : 'Copy'}</button>
        </div>
        <div className="text-content">{d}</div>
      </>;
    }
    if (!d || d.length === 0) return <div className="empty-state">— nothing found —</div>;
    if (activeTab === 'headings') return d.map((h, i) => <div key={i} className="result-item"><span className="result-tag">{h.level}</span><span className="result-text">{h.text}</span></div>);
    if (activeTab === 'links') return d.map((link, i) => <div key={i} className="result-item"><span className="result-tag">{i+1}</span><a href={link} target="_blank" rel="noreferrer" className="result-link result-text">{link}</a></div>);
    if (activeTab === 'images') return d.map((img, i) => <div key={i} className="result-item"><span className="result-tag">{i+1}</span><div className="result-img-wrap"><img src={img.src} alt={img.alt} className="result-img" onError={e => e.target.style.display='none'}/><span className="result-img-src">{img.alt && <strong>{img.alt}</strong>}{img.alt ? ' — ' : ''}{img.src}</span></div></div>);
    if (activeTab === 'tables') return d.map((table, ti) => <div key={ti} className="table-block"><div className="table-label">Table {ti+1} — {table.length} rows</div><div className="table-wrap"><table className="scraped-table"><thead><tr>{(table[0]||[]).map((c,ci) => <th key={ci}>{c}</th>)}</tr></thead><tbody>{table.slice(1).map((row,ri) => <tr key={ri}>{row.map((c,ci) => <td key={ci}>{c}</td>)}</tr>)}</tbody></table></div></div>);
  };

  return (
    <div className="scraper-root">
      <div className="scraper-header">
        <h1 className="scraper-title">Web Scraper</h1>
        <p className="scraper-subtitle">Puppeteer · Node.js + React + Vite</p>
      </div>
      <div className="info-note">Just run <code>npm install</code> then <code>npm start</code> — both backend and UI start together.</div>
      <div className="url-row">
        <input className="url-input" value={url} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleScrape()} placeholder="https://example.com"/>
        <button className="scrape-btn" onClick={handleScrape} disabled={status === 'loading'}>
          <span className={status === 'loading' ? 'spin' : ''}>{status === 'loading' ? Icons.loading : Icons.scrape}</span>
          {status === 'loading' ? 'Scraping...' : 'Scrape'}
        </button>
      </div>
      <div className="options-row">
        {TABS.map(key => <button key={key} className={`option-chip${activeOptions[key] ? ' active' : ''}`} onClick={() => toggleOption(key)}>{Icons[key]} {TAB_LABELS[key]}</button>)}
      </div>
      {status === 'loading' && <div className="status-bar loading"><span className="spin">{Icons.loading}</span> Fetching page...</div>}
      {status === 'error' && <div className="status-bar error">Error: {errorMsg}</div>}
      {status === 'success' && <div className="status-bar success">Scraped — {totalItems} items found</div>}
      <div className="tabs">
        {TABS.map(key => <button key={key} className={`tab-btn${activeTab === key ? ' active' : ''}`} onClick={() => setActiveTab(key)}>{Icons[key]} {TAB_LABELS[key]} <span className={`tab-count${count(key) > 0 ? ' has-data' : ''}`}>{count(key)}</span></button>)}
      </div>
      <div className="results-panel">{renderResults()}</div>
    </div>
  );
}

// ── CRAWLER ───────────────────────────────────────────────────────────────────
export function CrawlMode({ t }) {
  const [url, setUrl]             = useState('https://old.dlsu.edu.ph/offices/registrar/');
  const [maxPages, setMaxPages]   = useState(10);
  const [concurrency, setConcurrency] = useState(3);
  const [crawling, setCrawling]   = useState(false);
  const [results, setResults]     = useState([]);
  const [done, setDone]           = useState(0);
  const [queueSize, setQueueSize] = useState(0);
  const [activeIdx, setActiveIdx] = useState(null);
  const [errorMsg, setErrorMsg]   = useState('');
  const [summary, setSummary]     = useState(null);
  const [logs, setLogs]           = useState([]);
  const [saveInfo, setSaveInfo]   = useState(null);
  const [copied, setCopied]       = useState(false);
  const logRef = useRef(null);

  const addLog = (msg) => {
    setLogs(prev => { const next = [...prev.slice(-30), msg]; return next; });
    setTimeout(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, 50);
  };

  const checkSave = async (u) => {
    try {
      const domain = new URL(u).hostname;
      const res = await fetch(`/crawl-state?domain=${domain}`);
      const json = await res.json();
      setSaveInfo(json.hasSave ? json : null);
    } catch { setSaveInfo(null); }
  };

  const handleClearSave = async () => {
    try {
      const domain = new URL(url).hostname;
      await fetch('/crawl-clear', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ domain }) });
      setSaveInfo(null);
    } catch {}
  };

  const handleCrawl = (resume = true) => {
    if (!url.trim()) return;
    setCrawling(true); setResults([]); setDone(0); setQueueSize(0);
    setErrorMsg(''); setSummary(null); setLogs([]); setActiveIdx(null);
    setSaveInfo(null);

    const params = new URLSearchParams({ url: url.trim(), maxPages, concurrency, resume });
    const es = new EventSource(`/crawl?${params}`);

    es.onmessage = (e) => {
      const { type, data } = JSON.parse(e.data);
      if (type === 'status') {
        addLog(data.message);
        setDone(data.done || 0);
        setQueueSize(data.queue || 0);
      } else if (type === 'page') {
        setResults(prev => { const next = [...prev, data]; if (next.length === 1) setActiveIdx(0); return next; });
        setDone(data.done);
        setQueueSize(data.queue);
        addLog(`✓ ${data.url.replace(/https?:\/\/[^/]+/, '') || '/'} — ${data.headings?.length || 0} headings`);
      } else if (type === 'done') {
        setSummary(data);
        setCrawling(false);
        es.close();
        addLog(`Done — ${data.pagesScraped} scraped, ${data.pagesFailed} failed`);
      } else if (type === 'error') {
        setErrorMsg(data.message);
        setCrawling(false);
        es.close();
      }
    };

    es.onerror = () => {
      if (crawling) { setErrorMsg('Connection lost — state saved, you can resume.'); setCrawling(false); }
      es.close();
    };
  };

  const copyAll = () => {
    const all = results.filter(r => r.status === 'ok' && r.text).map(r => `=== ${r.url} ===\n${r.text}`).join('\n\n');
    navigator.clipboard.writeText(all);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };

  const pct = maxPages > 0 ? Math.round((done / maxPages) * 100) : 0;
  const active = results[activeIdx];

  return (
    <div className="crawl-root">
      <div className="scraper-header" style={{ marginBottom: '1.5rem', borderBottom: `0.5px solid ${t.border}`, paddingBottom: '1.25rem' }}>
        <h1 className="scraper-title">Web Crawler</h1>
        <p className="scraper-subtitle">Puppeteer · Parallel tabs · No revisits · Live updates</p>
      </div>

      {saveInfo && !crawling && (
        <div className="save-banner">
          <span>Saved state — <b>{saveInfo.results}</b> pages done, <b>{saveInfo.queue}</b> in queue · {new Date(saveInfo.savedAt).toLocaleString()}</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="sm-btn" style={{ background: '#3b6d11' }} onClick={() => handleCrawl(true)}>Resume</button>
            <button className="sm-btn" style={{ background: '#a32d2d' }} onClick={handleClearSave}>Clear</button>
            <button className="sm-btn" style={{ background: '#5f5e5a' }} onClick={() => handleCrawl(false)}>Fresh start</button>
          </div>
        </div>
      )}

      <div className="crawl-row">
        <input className="crawl-input" value={url} onChange={e => { setUrl(e.target.value); try { checkSave(e.target.value); } catch {} }} placeholder="https://old.dlsu.edu.ph/offices/registrar/" onKeyDown={e => e.key === 'Enter' && handleCrawl()} />
        <span className="label-hint">Max</span>
        <input className="num-input" type="number" min="1" max="200" value={maxPages} onChange={e => setMaxPages(e.target.value)} />
        <span className="label-hint">Tabs</span>
        <input className="num-input" type="number" min="1" max="10" value={concurrency} onChange={e => setConcurrency(e.target.value)} />
        <button className="crawl-btn" onClick={() => handleCrawl(true)} disabled={crawling}>
          <span className={crawling ? 'spin' : ''}>{crawling ? Icons.loading : Icons.crawl}</span>
          {crawling ? 'Crawling...' : 'Crawl'}
        </button>
        {results.length > 0 && !crawling && (
          <button className="crawl-btn" style={{ background: '#3b6d11' }} onClick={copyAll}>
            {Icons.copy} {copied ? 'Copied!' : 'Copy all text'}
          </button>
        )}
      </div>

      {/* Progress bar */}
      {(crawling || done > 0) && (
        <div className="progress-wrap">
          <div className="progress-header">
            <span>{done} / {maxPages} pages</span>
            <span>{pct}% · {queueSize} in queue</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      {/* Live log */}
      {logs.length > 0 && (
        <div className="live-log" ref={logRef}>
          {logs.map((l, i) => <div key={i}>{l}</div>)}
        </div>
      )}

      {errorMsg && <div className="status-bar error" style={{ marginBottom: '1rem' }}>Error: {errorMsg}</div>}

      {summary && (
        <div className="crawl-summary">
          <span><b>{summary.pagesScraped}</b> scraped</span>
          <span><b>{summary.pagesFailed}</b> failed</span>
          <span><b>{summary.totalVisited}</b> visited</span>
          <span><b>{summary.queueRemaining}</b> remaining</span>
          <span><b>{summary.concurrency}</b> parallel tabs</span>
        </div>
      )}

      {results.length > 0 && (
        <div className="crawl-layout">
          <div className="crawl-sidebar">
            {results.map((r, i) => (
              <div key={i} className={`sidebar-item${activeIdx === i ? ' active' : ''}${r.status === 'failed' ? ' failed' : ''}`} onClick={() => setActiveIdx(i)}>
                <div className="sidebar-url">{r.url.replace(/https?:\/\/[^/]+/, '') || '/'}</div>
                <div className="sidebar-meta">{r.status === 'failed' ? 'Failed' : `${r.headings?.length || 0} headings · ${r.linkCount || 0} links`}</div>
              </div>
            ))}
            {crawling && <div className="sidebar-item" style={{ opacity: 0.5 }}>Crawling...</div>}
          </div>
          <div className="crawl-main">
            {active ? (
              <>
                <div className="crawl-page-header">
                  <a href={active.url} target="_blank" rel="noreferrer" className="crawl-page-url">{active.url}</a>
                  <button className="copy-btn" onClick={() => navigator.clipboard.writeText(active.text || '')}>{Icons.copy} Copy text</button>
                </div>
                <div className="crawl-page-body">
                  {active.status === 'failed'
                    ? <div style={{ color: t.errorText, fontSize: 12 }}>Failed: {active.error}</div>
                    : <>
                        {active.headings?.length > 0 && <>
                          <div className="crawl-section-title">Headings ({active.headings.length})</div>
                          {active.headings.map((h, i) => <div key={i} className="crawl-heading-item"><span className="result-tag">{h.level}</span><span style={{ fontSize: 12 }}>{h.text}</span></div>)}
                        </>}
                        {active.text && <>
                          <div className="crawl-section-title" style={{ marginTop: 16 }}>Text Content</div>
                          <div className="crawl-text-block">{active.text}</div>
                        </>}
                      </>
                  }
                </div>
              </>
            ) : <div className="empty-state">← select a page from the list</div>}
          </div>
        </div>
      )}
    </div>
  );
}

// ── ROOT ──────────────────────────────────────────────────────────────────────
export default function Root() {
  const [mode, setMode]   = useState('scrape');
  const [dark, setDark]   = useState(false);
  const t = dark ? DARK : LIGHT;

  return (
    <>
      <style>{makeStyles(t)}</style>
      <div className="app-wrap">
        <div className="mode-bar">
          <button className={`mode-btn${mode === 'scrape' ? ' active' : ''}`} onClick={() => setMode('scrape')}>Scraper</button>
          <button className={`mode-btn${mode === 'crawl' ? ' active' : ''}`} onClick={() => setMode('crawl')}>Crawler</button>
          <button className="theme-btn" onClick={() => setDark(d => !d)}>{dark ? Icons.sun : Icons.moon} {dark ? 'Light' : 'Dark'}</button>
        </div>
        {mode === 'scrape' ? <ScraperMode t={t} /> : <CrawlMode t={t} />}
      </div>
    </>
  );
}