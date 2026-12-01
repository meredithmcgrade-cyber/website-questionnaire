import { notFound } from 'next/navigation';
import Link from 'next/link';
import Logo from '../../../components/logo';
import { SECTIONS, visibleQuestions, numberMap, formatAnswer } from '../../../lib/questions';
import { recommend, TIERS } from '../../../lib/tier';
import { getSubmission } from '../../../lib/store';
import SummaryActions from './print-button';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const record = await getSubmission(id);
  return { title: record ? `${record.contact.company} | Website questionnaire summary` : 'Summary not found' };
}

const pillFor = (level) => (level === 3 ? 'pill-strong' : level === 2 ? 'pill-muted' : 'pill-outline');
const pad = (n) => String(n).padStart(2, '0');

export default async function Summary({ params }) {
  const { id } = await params;
  const record = await getSubmission(id);
  if (!record) notFound();

  const { contact, answers, notes } = record;
  const rec = recommend(answers);
  const numbers = numberMap(answers);
  const date = new Date(record.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Chicago' });

  const digest = SECTIONS.flatMap((s) => visibleQuestions(s, answers))
    .filter((q) => notes[q.id])
    .map((q) => ({ key: q.id, num: pad(numbers[q.id]), question: q.text, note: notes[q.id] }));
  if (record.closingNote) digest.push({ key: 'closing', num: 'End', question: 'Anything else', note: record.closingNote });
  const noteLine =
    digest.length === 0 ? 'The client did not add notes.' : digest.length === 1 ? 'The client added 1 note. It is shown with its answer.' : `The client added ${digest.length} notes. They are shown with their answers.`;

  return (
    <div className="app">
      <header className="topbar">
        <Logo />
      </header>
      <main className="column wide stack-16">
        <header className="stack-2">
          <Link className="link small no-print" href="/team">
            All responses
          </Link>
          <div className="stack-1">
            <p className="small secondary">Website questionnaire summary</p>
            <div className="header-row">
              <h1 className="t-title">{contact.company}</h1>
              <SummaryActions />
            </div>
          </div>
          <p className="secondary">
            {contact.name}
            {contact.role ? `, ${contact.role}` : ''} | <a href={`mailto:${contact.email}`}>{contact.email}</a> | Submitted {date}
          </p>
        </header>

        <div className="stack-6">
          <section className="stack-3" aria-labelledby="rec">
            <div className="stack-2">
              <h2 className="t-h1" id="rec">
                Recommended tier: {rec.tierInfo.name}
              </h2>
              <p>{rec.tierInfo.summary}</p>
            </div>
            <ol className="tier-scale" aria-label="Where this tier sits">
              {[1, 2, 3, 4].map((n) => (
                <li key={n} className={n === rec.tier ? 'current' : undefined} aria-current={n === rec.tier ? 'true' : undefined}>
                  Tier {n}
                  <span className="name"> {TIERS[n].name.replace(`Tier ${n} `, '')}</span>
                </li>
              ))}
            </ol>
            <ul className="bullets">
              {rec.tierInfo.includes.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </section>

          <section className="surface padded stack-4" aria-labelledby="why">
            <h2 className="t-h3" id="why">
              Why this tier
            </h2>
            <p>{rec.reasons.join(' ')}</p>
            <div>
              {rec.areas.map((x) => (
                <div className="area" key={x.key}>
                  <div className="split">
                    <span className="label">{x.name}</span>
                    <span className={`pill ${pillFor(x.level)} area-pill-mobile`}>Tier {x.level}</span>
                  </div>
                  <p>{x.reasons.join(' ')}</p>
                  <span className={`pill ${pillFor(x.level)} area-pill-desktop`}>Tier {x.level}</span>
                </div>
              ))}
            </div>
            <p className="small secondary">Creative sets the floor. Two other areas pointing higher move it up one level. The team confirms the final tier.</p>
          </section>
        </div>

        {digest.length > 0 && (
          <section className="stack-3" aria-labelledby="notes">
            <h2 className="t-h2" id="notes">
              Client notes
            </h2>
            <div className="ruled">
              {digest.map((n) => (
                <div className="digest" key={n.key}>
                  <span className="small secondary">{n.num}</span>
                  <div className="stack-1">
                    <p style={{ whiteSpace: 'pre-wrap' }}>{n.note}</p>
                    <p className="small secondary">{n.question}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="stack-3" aria-labelledby="addons">
          <div className="split">
            <h2 className="t-h2" id="addons">
              Add-ons
            </h2>
            {rec.addOns.length > 0 && <span className="pill pill-page">{rec.addOns.length} outside this tier</span>}
          </div>
          {rec.tier === 4 ? (
            <p>Tier 4 is a custom proposal, so everything they asked for is scoped in its own discovery phase.</p>
          ) : rec.addOns.length === 0 ? (
            <p>Everything they asked for fits within this tier.</p>
          ) : (
            <>
              <p className="secondary">These asks go beyond what {rec.tierInfo.name} includes. Scope and price each one separately.</p>
              <div className="ruled">
                {rec.addOns.map((x) => (
                  <div className="stack-2" key={x.key}>
                    <div className="stack-1">
                      <div className="split top">
                        <span className="label">{x.title}</span>
                        <span className="pill pill-page">{x.level} effort</span>
                      </div>
                      <p className="small secondary">
                        {x.stage}. {x.asked} {x.included}
                      </p>
                    </div>
                    <p>{x.effort}</p>
                  </div>
                ))}
              </div>
              <p className="small secondary">Effort levels are rough guides, not estimates. Confirm each one when scoping.</p>
            </>
          )}
        </section>

        <section className="stack-3" aria-labelledby="scope">
          <h2 className="t-h2" id="scope">
            Things to scope
          </h2>
          {rec.flags.length ? (
            <ul className="bullets">
              {rec.flags.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          ) : (
            <p>Nothing unusual came up.</p>
          )}
        </section>

        <div className="stack-8">
          <div className="stack-1">
            <h2 className="t-h2">What they told us</h2>
            <p className="secondary">{noteLine}</p>
          </div>
          {SECTIONS.map((s) => (
            <section className="stack-3" key={s.id} aria-labelledby={`a-${s.id}`}>
              <h3 className="t-h3" id={`a-${s.id}`}>
                {s.title}
              </h3>
              <div className="surface">
                {visibleQuestions(s, answers).map((q) => {
                  const text = formatAnswer(q, answers[q.id]);
                  return (
                    <div className="row" key={q.id}>
                      <span className="num small secondary">{pad(numbers[q.id])}</span>
                      <div className="qa">
                        <span className="question small secondary">{q.text}</span>
                        <span className={`answer${text ? '' : ' empty'}`}>
                          {text || 'No answer'}
                          {notes[q.id] && (
                            <span className="note">
                              <span className="small secondary">Client note</span>
                              <span>{notes[q.id]}</span>
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
