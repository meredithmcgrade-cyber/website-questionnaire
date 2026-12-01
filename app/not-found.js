import Link from 'next/link';
import Logo from '../components/logo';

export const metadata = { title: 'Page not found | Signal Theory' };

export default function NotFound() {
  return (
    <div className="app">
      <header className="topbar">
        <Logo />
      </header>
      <main className="column">
        <div className="stack-2">
          <h1 className="t-title">We couldn&rsquo;t find that page</h1>
          <p className="secondary">The link may be wrong, or the response may have been removed.</p>
        </div>
        <div>
          <Link className="btn btn-secondary" href="/team">
            Back to responses
          </Link>
        </div>
      </main>
    </div>
  );
}
