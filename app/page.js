'use client';

// The client questionnaire. One question per screen, contact details at the end,
// and a short result for the client once their answers are sent.

import { useEffect, useMemo, useRef, useState } from 'react';
import Logo from '../components/logo';
import { SECTIONS, visibleQuestions, isAnswered, formatAnswer } from '../lib/questions';
import { clientResult } from '../lib/result';

const STORAGE_KEY = 'st-questionnaire-v2';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const empty = {
  view: 'welcome',
  index: 0,
  answers: {},
  notes: {},
  closingNote: '',
  contact: { name: '', role: '', company: '', email: '' },
};

const NEXT_STEPS_BEFORE = [
  'You answer the questions. It takes about 10 minutes.',
  'We review your answers as a team.',
  'We meet and bring a recommended approach.',
];
const NEXT_STEPS_AFTER = ['We review your answers as a team.', 'We email you to set up a call.', 'We bring a recommended approach to that call.'];

function Steps({ items, gap = 2 }) {
  return (
    <div className={`stack-${gap}`}>
      <p className="label">What happens next</p>
      <ol className="steps">
        {items.map((text, i) => (
          <li key={text}>
            <span>{i + 1}</span>
            <span>{text}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Progress({ step, label }) {
  return (
    <div className="progress" role="group" aria-label={`Part ${step} of ${SECTIONS.length}: ${label}`}>
      <div className="bar" aria-hidden="true">
        {SECTIONS.map((s, i) => (
          <span key={s.id} className={i < step ? 'on' : undefined} />
        ))}
      </div>
      <p className="small secondary">{label}</p>
    </div>
  );
}

export default function Questionnaire() {
  const [state, setState] = useState(empty);
  const [loaded, setLoaded] = useState(false);
  const [returning, setReturning] = useState(false);
  const [editing, setEditing] = useState(false);
  const [noteOpen, setNoteOpen] = useState({});
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [answersId, setAnswersId] = useState('');
  const [hp, setHp] = useState('');
  const [direction, setDirection] = useState('forward');
  const headingRef = useRef(null);
  const first = useRef(true);

  const { view, index, answers, notes, contact } = state;

  // Restore saved progress so a client can stop and come back.
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && typeof saved === 'object' && Object.keys(saved.answers || {}).length > 0) {
        setState({ ...empty, ...saved, contact: { ...empty.contact, ...saved.contact }, view: 'welcome' });
        setReturning(true);
      }
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded || view === 'done') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state, loaded, view]);

  // Move focus to the heading whenever the screen changes.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    headingRef.current?.focus();
  }, [view, index]);

  const flat = useMemo(
    () => SECTIONS.flatMap((section, si) => visibleQuestions(section, answers).map((q) => ({ q, section, step: si + 1 }))),
    [answers]
  );
  const answered = flat.filter(({ q }) => isAnswered(q, answers[q.id])).length;
  const current = flat[Math.min(index, flat.length - 1)];

  const go = (patch) => {
    setError('');
    setSendError('');
    setFieldErrors({});
    setState((s) => ({ ...s, ...patch }));
  };

  const setAnswer = (id, value) => {
    setError('');
    setState((s) => ({ ...s, answers: { ...s.answers, [id]: value } }));
  };
  const toggle = (q, value) => {
    const cur = Array.isArray(answers[q.id]) ? answers[q.id] : [];
    const option = q.options.find((o) => o.value === value);
    let next;
    if (cur.includes(value)) next = cur.filter((v) => v !== value);
    else if (option?.exclusive) next = [value];
    else next = [...cur.filter((v) => !q.options.find((o) => o.value === v)?.exclusive), value];
    setAnswer(q.id, next);
  };
  const setNote = (id, value) =>
    setState((s) => {
      const n = { ...s.notes };
      if (value) n[id] = value;
      else delete n[id];
      return { ...s, notes: n };
    });

  const resume = () => {
    const firstOpen = flat.findIndex(({ q }) => !isAnswered(q, answers[q.id]));
    setReturning(false);
    go(firstOpen === -1 ? { view: 'review' } : { view: 'question', index: firstOpen });
  };

  const next = () => {
    const { q } = current;
    if (!isAnswered(q, answers[q.id])) {
      setError(q.type === 'single' ? 'Choose an option to continue.' : q.type === 'multi' ? 'Choose at least one option to continue.' : 'Enter an answer to continue.');
      return;
    }
    setDirection('forward');
    if (editing || index >= flat.length - 1) {
      setEditing(false);
      go({ view: 'review' });
    } else go({ index: index + 1 });
  };
  const back = () => {
    setDirection('back');
    if (editing) {
      setEditing(false);
      go({ view: 'review' });
    } else if (index === 0) go({ view: 'welcome' });
    else go({ index: index - 1 });
  };

  const send = async () => {
    const errs = {};
    if (!contact.name.trim()) errs.name = 'Enter your full name.';
    if (!contact.company.trim()) errs.company = 'Enter your company or brand.';
    if (!EMAIL.test(contact.email.trim())) errs.email = 'Enter an email address, like name@company.com.';
    setFieldErrors(errs);
    setSendError('');
    if (Object.keys(errs).length) return;
    setSending(true);
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contact, answers, notes, closingNote: state.closingNote, website: hp }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || '');
      setAnswersId(data.answersId || '');
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {}
      go({ view: 'done' });
    } catch {
      setSendError("We couldn't send your answers. Check your connection and try again. They are still saved on this device.");
    } finally {
      setSending(false);
    }
  };

  const startOver = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {}
    setReturning(false);
    setEditing(false);
    setNoteOpen({});
    setState(empty);
  };

  const setContact = (key, value) => setState((s) => ({ ...s, contact: { ...s.contact, [key]: value } }));

  let body;

  if (view === 'welcome') {
    body = returning ? (
      <>
        <h1 className="t-title" ref={headingRef} tabIndex={-1}>
          Tell us about your web project
        </h1>
        <div className="notice">
          <p>
            Welcome back. You answered {answered} of {flat.length} questions on this device.
          </p>
          <button type="button" className="link" onClick={() => go({ view: 'startover' })}>
            Start over
          </button>
        </div>
        <div className="footer">
          <button type="button" className="btn btn-primary" onClick={resume}>
            Continue where you left off
          </button>
        </div>
      </>
    ) : (
      <>
        <div className="stack-3">
          <h1 className="t-title" ref={headingRef} tabIndex={-1}>
            Tell us about your web project
          </h1>
          <p>Your answers help us recommend the right approach before we talk.</p>
        </div>
        <Steps items={NEXT_STEPS_BEFORE} gap={4} />
        <div className="footer">
          <button type="button" className="btn btn-primary" onClick={() => {
            setDirection('forward');
            go({ view: 'question', index: 0 });
          }}>
            Start
          </button>
        </div>
      </>
    );
  }

  if (view === 'startover') {
    body = (
      <>
        <div className="stack-3">
          <h1 className="t-title" ref={headingRef} tabIndex={-1}>
            Start over?
          </h1>
          <p>
            This clears the {answered} {answered === 1 ? 'answer' : 'answers'} saved on this device. You cannot undo it.
          </p>
        </div>
        <div className="footer">
          <button type="button" className="btn btn-primary" onClick={() => go({ view: 'welcome' })}>
            Keep my answers
          </button>
          <button type="button" className="btn btn-secondary" onClick={startOver}>
            Clear answers and start over
          </button>
        </div>
      </>
    );
  }

  if (view === 'question' && current) {
    const { q, section, step } = current;
    const value = answers[q.id];
    const hasNote = Boolean(notes[q.id]) || noteOpen[q.id];
    const describedBy = [q.help && `${q.id}-help`, error && `${q.id}-error`].filter(Boolean).join(' ') || undefined;
    const last = index >= flat.length - 1;
    body = (
      <>
        <Progress step={step} label={section.title} />
        {/* Keyed by question so each one slides in: from the right going forward, from the left going back. */}
        <div className={`stack-6 slide-${direction}`} key={q.id}>
          <div className="stack-2">
            <h1 className="t-h2" id={`${q.id}-label`} ref={headingRef} tabIndex={-1}>
              {q.text}
            </h1>
            {q.help && (
              <p className="small secondary" id={`${q.id}-help`}>
                {q.help}
              </p>
            )}
            {error && (
              <p className="error-text" id={`${q.id}-error`} role="alert">
                {error}
              </p>
            )}
          </div>
          <div className="stack-4">
            {(q.type === 'single' || q.type === 'multi') && (
              <fieldset className="options" aria-labelledby={`${q.id}-label`} aria-describedby={describedBy}>
                {q.options.map((o) => {
                  const checked = q.type === 'single' ? value === o.value : Array.isArray(value) && value.includes(o.value);
                  return (
                    <label className="option" key={o.value}>
                      <input
                        type={q.type === 'single' ? 'radio' : 'checkbox'}
                        name={q.id}
                        checked={checked}
                        onChange={() => (q.type === 'single' ? setAnswer(q.id, o.value) : toggle(q, o.value))}
                      />
                      <span className={q.type === 'single' ? 'mark' : 'mark box'} aria-hidden="true" />
                      <span>{o.label}</span>
                    </label>
                  );
                })}
              </fieldset>
            )}
            {(q.type === 'long' || q.type === 'text') && (
              <div className={`field${error ? ' invalid' : ''}`}>
                <label htmlFor={`${q.id}-input`}>Your answer</label>
                {q.type === 'long' ? (
                  <textarea id={`${q.id}-input`} value={value || ''} aria-describedby={describedBy} onChange={(e) => setAnswer(q.id, e.target.value)} />
                ) : (
                  <input id={`${q.id}-input`} type="text" value={value || ''} aria-describedby={describedBy} onChange={(e) => setAnswer(q.id, e.target.value)} />
                )}
                {q.placeholder && <p className="small secondary">{q.placeholder}.</p>}
              </div>
            )}
            {hasNote ? (
              <div className="field">
                <label htmlFor={`${q.id}-note`}>Your note (optional)</label>
                <textarea id={`${q.id}-note`} value={notes[q.id] || ''} onChange={(e) => setNote(q.id, e.target.value)} />
              </div>
            ) : (
              <button type="button" className="link" onClick={() => setNoteOpen((n) => ({ ...n, [q.id]: true }))}>
                Add a note
              </button>
            )}
          </div>
        </div>
        <div className="footer">
          <div className="actions">
            <button type="button" className="btn btn-secondary" onClick={back}>
              Back
            </button>
            <button type="button" className="btn btn-primary" onClick={next}>
              {editing ? 'Save answer' : last ? 'Review answers' : 'Next'}
            </button>
          </div>
        </div>
      </>
    );
  }

  if (view === 'review') {
    body = (
      <>
        <div className="stack-2">
          <h1 className="t-title" ref={headingRef} tabIndex={-1}>
            Check your answers
          </h1>
          <p>Change anything that is not right. Nothing is sent until the next step.</p>
        </div>
        {SECTIONS.map((section) => (
          <section className="stack-3" key={section.id} aria-labelledby={`review-${section.id}`}>
            <h2 className="t-h3" id={`review-${section.id}`}>
              {section.title}
            </h2>
            <div className="surface">
              {visibleQuestions(section, answers).map((q) => (
                <div className="row" key={q.id}>
                  <div className="qa">
                    <span className="question small secondary">{q.text}</span>
                    <span className="answer">
                      {formatAnswer(q, answers[q.id])}
                      {notes[q.id] ? ' (with a note)' : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="link small"
                    style={{ alignItems: 'flex-start', justifyContent: 'flex-end' }}
                    aria-label={`Change your answer to: ${q.text}`}
                    onClick={() => {
                      setEditing(true);
                      go({ view: 'question', index: flat.findIndex((f) => f.q.id === q.id) });
                    }}
                  >
                    Change
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}
        <div className="field">
          <label htmlFor="closing">Anything else we should know? (optional)</label>
          <textarea id="closing" value={state.closingNote} onChange={(e) => setState((s) => ({ ...s, closingNote: e.target.value }))} />
        </div>
        <div className="footer">
          <div className="actions">
            <button type="button" className="btn btn-secondary" onClick={() => go({ view: 'question', index: flat.length - 1 })}>
              Back
            </button>
            <button type="button" className="btn btn-primary" onClick={() => go({ view: 'details' })}>
              Continue
            </button>
          </div>
        </div>
      </>
    );
  }

  if (view === 'details') {
    const field = (key, label, type = 'text', autoComplete) => (
      <div className={`field${fieldErrors[key] ? ' invalid' : ''}`}>
        <label htmlFor={`contact-${key}`}>{label}</label>
        <input
          id={`contact-${key}`}
          type={type}
          autoComplete={autoComplete}
          value={contact[key]}
          aria-invalid={fieldErrors[key] ? 'true' : undefined}
          aria-describedby={fieldErrors[key] ? `contact-${key}-error` : undefined}
          onChange={(e) => setContact(key, e.target.value)}
        />
        {fieldErrors[key] && (
          <p className="error-text" id={`contact-${key}-error`}>
            {fieldErrors[key]}
          </p>
        )}
      </div>
    );
    body = (
      <form
        className="stack-8"
        style={{ flex: 1 }}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <div className="stack-2">
          <h1 className="t-title" ref={headingRef} tabIndex={-1}>
            Who should we follow up with?
          </h1>
          <p>We use these details to get back to you about this project.</p>
        </div>
        <div className="stack-4">
          {sendError && (
            <p className="error-text" role="alert">
              {sendError}
            </p>
          )}
          <div className="stack-6">
            {field('name', 'Full name', 'text', 'name')}
            {field('role', 'Your role (optional)', 'text', 'organization-title')}
            {field('company', 'Company or brand', 'text', 'organization')}
            {field('email', 'Email', 'email', 'email')}
          </div>
          {/* TODO: link "privacy notice" to Signal Theory's published notice. */}
          <p className="small secondary">We do not use them for anything else.</p>
          <div className="hp" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input id="website" tabIndex={-1} autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} />
          </div>
        </div>
        <div className="footer">
          <div className="actions">
            <button type="button" className="btn btn-secondary" disabled={sending} onClick={() => go({ view: 'review' })}>
              Back
            </button>
            <button type="submit" className="btn btn-primary" disabled={sending}>
              {sending ? 'Sending your answers' : sendError ? 'Try again' : 'Send answers'}
            </button>
          </div>
        </div>
      </form>
    );
  }

  if (view === 'done') {
    const result = clientResult(answers);
    const firstName = contact.name.trim().split(/\s+/)[0];
    body = (
      <>
        <div className="stack-2">
          <h1 className="t-title" ref={headingRef} tabIndex={-1}>
            Thanks{firstName ? `, ${firstName}` : ''}
          </h1>
          <p>We have your answers. Here is what we heard and what happens next.</p>
        </div>
        <div className="surface padded stack-3">
          <h2 className="t-h3">{result.headline}</h2>
          {result.points.length > 0 && (
            <ul className="bullets">
              {result.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
        </div>
        <Steps items={NEXT_STEPS_AFTER} />
        {answersId && (
          <div className="footer">
            <a className="btn btn-secondary" href={`/answers/${answersId}`}>
              View your answers
            </a>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="app">
      <header className="topbar">
        <Logo />
      </header>
      <main className={`column panel${view === 'question' ? ' question' : ''}${view === 'review' ? ' wide' : ''}`}>{loaded ? body : null}</main>
    </div>
  );
}
