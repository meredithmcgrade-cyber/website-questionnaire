import { cookies } from 'next/headers';
import Link from 'next/link';
import Logo from '../../components/logo';
import { TEAM_COOKIE, teamToken } from '../../lib/auth';
import { listSubmissions } from '../../lib/store';
import { recommend } from '../../lib/tier';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Responses | Signal Theory', robots: { index: false, follow: false } };

const pillFor = (tier) => (tier >= 3 ? 'pill-strong' : tier === 2 ? 'pill-muted' : 'pill-outline');

// Sign-in still uses the shared team password. Google sign-in with an admin list replaces it in the next step.
export default async function Team({ searchParams }) {
  const sp = await searchParams;
  const token = teamToken();
  const jar = await cookies();
  const authed = token && jar.get(TEAM_COOKIE)?.value === token;

  if (!authed) {
    return (
      <div className="app">
        <header className="topbar">
          <Logo />
        </header>
        <main className="column panel">
          <div className="stack-3">
            <h1 className="t-title">Sign in</h1>
            <p>For Signal Theory staff.</p>
          </div>
          {!token ? (
            <p className="error-text" role="alert">
              The team password has not been set up yet.
            </p>
          ) : (
            <form className="stack-8" method="post" action="/api/team-login">
              <div className={`field${sp?.error ? ' invalid' : ''}`}>
                <label htmlFor="password">Team password</label>
                <input id="password" name="password" type="password" required autoComplete="current-password" aria-describedby={sp?.error ? 'password-error' : undefined} />
                {sp?.error && (
                  <p className="error-text" id="password-error" role="alert">
                    That password is not right. Check it and try again.
                  </p>
                )}
              </div>
              <div className="footer">
                <button className="btn btn-primary" type="submit">
                  View responses
                </button>
              </div>
            </form>
          )}
        </main>
      </div>
    );
  }

  const records = await listSubmissions();
  const count = records.length;

  return (
    <div className="app">
      <header className="topbar">
        <Logo />
      </header>
      <main className="column table panel">
        <div className="stack-2">
          <h1 className="t-title">Responses</h1>
          <p className={count ? 'secondary' : undefined} style={{ maxWidth: 560 }}>
            {count === 0
              ? 'No completed questionnaires yet. Send the questionnaire link to a client and their response will appear here.'
              : `${count} completed ${count === 1 ? 'questionnaire' : 'questionnaires'}, newest first.`}
          </p>
        </div>
        {count > 0 && (
          <div className="surface table">
            <div className="head small secondary" aria-hidden="true">
              <span>Company</span>
              <span>Contact</span>
              <span>Completed</span>
              <span>Recommended tier</span>
              <span>Add-ons</span>
              <span />
            </div>
            {records.map((r) => {
              const rec = recommend(r.answers);
              const date = new Date(r.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Chicago' });
              const n = rec.addOns.length;
              const addOns = rec.tier === 4 ? 'Scoped in discovery' : n === 0 ? 'None' : `${n} add-on${n === 1 ? '' : 's'}`;
              return (
                <Link className="tr" href={`/summary/${r.id}`} key={r.id}>
                  <span className="label">{r.contact.company}</span>
                  <span className="small secondary">
                    {r.contact.name}
                    {r.contact.role ? `, ${r.contact.role}` : ''}
                  </span>
                  <span className="small">{date}</span>
                  <span>
                    <span className={`pill ${pillFor(rec.tier)}`}>{rec.tierInfo.name}</span>
                  </span>
                  <span className="small">{addOns}</span>
                  <span className="small open">Open</span>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
