'use client';

import { useState } from 'react';

const ShareIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="3.5" r="2" />
    <circle cx="4" cy="8" r="2" />
    <circle cx="12" cy="12.5" r="2" />
    <path d="M5.8 7 10.2 4.5M5.8 9l4.4 2.5" />
  </svg>
);
const FileIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9.5 1.5h-5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-9l-3-3Z" />
    <path d="M9.5 1.5v3h3" />
  </svg>
);

export default function SummaryActions() {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };
  return (
    <div className="actions no-print" style={{ flex: 'none' }}>
      <button type="button" className="btn btn-primary" onClick={copy} aria-live="polite">
        {copied ? 'Link copied' : 'Copy link'}
        <ShareIcon />
      </button>
      <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
        Save as PDF
        <FileIcon />
      </button>
    </div>
  );
}
