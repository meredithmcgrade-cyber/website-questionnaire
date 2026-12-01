import { notFound } from 'next/navigation';
import Logo from '../../../components/logo';
import { SECTIONS, visibleQuestions, formatAnswer } from '../../../lib/questions';
import { getSubmissionByAnswersId } from '../../../lib/store';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your answers | Signal Theory', robots: { index: false, follow: false } };

// The client's read-only copy of what they sent. It shows no tier, add-ons or team notes.
export default async function Answers({ params }) {
  const { id } = await params;
  const record = await getSubmissionByAnswersId(id);
  if (!record) notFound();

  const { contact, answers, notes } = record;
  const date = new Date(record.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'America/Chicago' });

  return (
    <div className="app">
      <header className="topbar">
        <Logo />
      </header>
      <main className="column wide panel">
        <div className="stack-2">
          <h1 className="t-title">Your answers</h1>
          <p>
            Sent {date} for {contact.company}. This is a copy for your records. To change anything, get in touch with your Signal Theory contact.
          </p>
        </div>
        {SECTIONS.map((section) => (
          <section className="stack-3" key={section.id} aria-labelledby={`s-${section.id}`}>
            <h2 className="t-h3" id={`s-${section.id}`}>
              {section.title}
            </h2>
            <div className="surface">
              {visibleQuestions(section, answers).map((q) => {
                const text = formatAnswer(q, answers[q.id]);
                return (
                  <div className="row" key={q.id}>
                    <div className="qa">
                      <span className="question small secondary">{q.text}</span>
                      <span className={`answer${text ? '' : ' empty'}`}>
                        {text || 'No answer'}
                        {notes[q.id] && (
                          <span className="note">
                            <span className="small secondary">Your note</span>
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
        {record.closingNote && (
          <section className="stack-3" aria-labelledby="s-else">
            <h2 className="t-h3" id="s-else">
              Anything else
            </h2>
            <div className="surface padded" style={{ whiteSpace: 'pre-wrap' }}>
              {record.closingNote}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
