'use client';

import { useState } from 'react';

interface FieldErrors {
  name?: string;
  email?: string;
  project_type?: string;
  message?: string;
}

export function InquiryForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [projectType, setProjectType] = useState('Web Platform');
  const [budgetRange, setBudgetRange] = useState('$25k to $60k (INR 20L to 50L)');
  const [message, setMessage] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverMsg, setServerMsg] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  function validate(current = { name, email, project_type: projectType, message }): FieldErrors {
    const next: FieldErrors = {};
    if (current.name.trim().length < 2) next.name = 'Enter your full name (at least 2 characters).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(current.email.trim())) {
      next.email = 'Enter a valid work email address.';
    }
    if (current.project_type.trim().length < 2) next.project_type = 'Select a project scope.';
    if (current.message.trim().length < 15) {
      next.message = 'Describe your scope and timeline (at least 15 characters).';
    }
    return next;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched({ name: true, email: true, project_type: true, message: true });
    const v = validate();
    setErrors(v);
    if (Object.keys(v).length > 0) return;

    setSubmitting(true);
    setServerMsg(null);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          company: company || null,
          project_type: projectType,
          budget_range: budgetRange,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerMsg({ tone: 'error', text: data.error || 'Submission failed. Check fields and try again.' });
        return;
      }
      setServerMsg({
        tone: 'success',
        text: `Brief logged (Reference ${data.id.slice(0, 8)}). Our team reviews new briefs within one business day.`,
      });
      setName('');
      setEmail('');
      setCompany('');
      setMessage('');
      setTouched({});
      setErrors({});
    } catch {
      setServerMsg({ tone: 'error', text: 'Network error while sending brief. Please retry.' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="inquiry-panel" onSubmit={handleSubmit} noValidate>
      <div className="form-grid-2">
        <div className="field">
          <label htmlFor="inq-name" className="field__label">
            Full name (required)
          </label>
          <input
            id="inq-name"
            name="name"
            type="text"
            className="field__input"
            placeholder="Ananya Rao"
            value={name}
            aria-required="true"
            aria-invalid={Boolean(touched.name && errors.name)}
            aria-describedby="inq-name-help"
            onChange={(e) => {
              setName(e.target.value);
              if (touched.name) setErrors(validate({ name: e.target.value, email, project_type: projectType, message }));
            }}
            onBlur={() => {
              setTouched((t) => ({ ...t, name: true }));
              setErrors(validate());
            }}
          />
          <p id="inq-name-help" className={`field__help ${touched.name && errors.name ? 'field__help--error' : ''}`}>
            {touched.name && errors.name ? errors.name : ''}
          </p>
        </div>

        <div className="field">
          <label htmlFor="inq-email" className="field__label">
            Work email (required)
          </label>
          <input
            id="inq-email"
            name="email"
            type="email"
            className="field__input"
            placeholder="ananya@company.com"
            value={email}
            aria-required="true"
            aria-invalid={Boolean(touched.email && errors.email)}
            aria-describedby="inq-email-help"
            onChange={(e) => {
              setEmail(e.target.value);
              if (touched.email) setErrors(validate({ name, email: e.target.value, project_type: projectType, message }));
            }}
            onBlur={() => {
              setTouched((t) => ({ ...t, email: true }));
              setErrors(validate());
            }}
          />
          <p id="inq-email-help" className={`field__help ${touched.email && errors.email ? 'field__help--error' : ''}`}>
            {touched.email && errors.email ? errors.email : ''}
          </p>
        </div>
      </div>

      <div className="form-grid-2" style={{ marginTop: 'var(--space-sm)' }}>
        <div className="field">
          <label htmlFor="inq-company" className="field__label">
            Organization
          </label>
          <input
            id="inq-company"
            name="company"
            type="text"
            className="field__input"
            placeholder="Meridian Partners"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
          <p className="field__help" />
        </div>

        <div className="field">
          <label htmlFor="inq-type" className="field__label">
            Engagement track
          </label>
          <select
            id="inq-type"
            name="project_type"
            className="field__select"
            value={projectType}
            onChange={(e) => setProjectType(e.target.value)}
          >
            <option value="Web Platform">Web Platform</option>
            <option value="Product Engineering">Product Engineering</option>
            <option value="Digital Commerce">Digital Commerce</option>
            <option value="Brand & Design System">Brand &amp; Design System</option>
            <option value="Enterprise Security">Enterprise Security</option>
          </select>
          <p className="field__help" />
        </div>
      </div>

      <div className="field" style={{ marginTop: 'var(--space-sm)' }}>
        <label htmlFor="inq-budget" className="field__label">
          Target allocation
        </label>
        <select
          id="inq-budget"
          name="budget_range"
          className="field__select"
          value={budgetRange}
          onChange={(e) => setBudgetRange(e.target.value)}
        >
          <option value="$15k to $25k (INR 12L to 20L)">$15k to $25k (INR 12L to 20L)</option>
          <option value="$25k to $60k (INR 20L to 50L)">$25k to $60k (INR 20L to 50L)</option>
          <option value="$60k+ (INR 50L+)">$60k+ (INR 50L+)</option>
          <option value="Retainer / Dedicated Squad">Retainer / Dedicated Squad</option>
        </select>
        <p className="field__help" />
      </div>

      <div className="field" style={{ marginTop: 'var(--space-sm)' }}>
        <label htmlFor="inq-message" className="field__label">
          Project brief (required)
        </label>
        <textarea
          id="inq-message"
          name="message"
          className="field__textarea"
          placeholder="Outline the product goals, key milestones, and launch window."
          value={message}
          aria-required="true"
          aria-invalid={Boolean(touched.message && errors.message)}
          aria-describedby="inq-msg-help"
          onChange={(e) => {
            setMessage(e.target.value);
            if (touched.message) setErrors(validate({ name, email, project_type: projectType, message: e.target.value }));
          }}
          onBlur={() => {
            setTouched((t) => ({ ...t, message: true }));
            setErrors(validate());
          }}
        />
        <p id="inq-msg-help" className={`field__help ${touched.message && errors.message ? 'field__help--error' : ''}`}>
          {touched.message && errors.message ? errors.message : ''}
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-md)', marginTop: 'var(--space-md)' }}>
        <button type="submit" className="btn btn--accent" disabled={submitting} aria-busy={submitting}>
          {submitting ? 'Submitting brief…' : 'Submit project brief'}
        </button>
        <span aria-live="polite" className={`field__help ${serverMsg?.tone === 'error' ? 'field__help--error' : serverMsg?.tone === 'success' ? 'field__help--success' : ''}`}>
          {serverMsg ? serverMsg.text : 'Stored directly in SOLVARK inquiry ledger.'}
        </span>
      </div>
    </form>
  );
}
