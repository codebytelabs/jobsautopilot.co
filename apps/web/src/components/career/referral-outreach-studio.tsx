'use client';

import { useState, type ReactElement } from 'react';

type Props = {
  initialSubject?: string;
  initialBody?: string;
};

export function ReferralOutreachStudio({ initialSubject = '', initialBody = '' }: Props): ReactElement {
  const [contact, setContact] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);

  return (
    <section>
      <h2>Warm referral studio</h2>
      <p>Paste alumni or prior-colleague paths. No LinkedIn automation.</p>
      <label>
        Contact
        <input value={contact} onChange={(e) => setContact(e.target.value)} />
      </label>
      <label>
        Company
        <input value={company} onChange={(e) => setCompany(e.target.value)} />
      </label>
      <label>
        Role
        <input value={role} onChange={(e) => setRole(e.target.value)} />
      </label>
      <label>
        Subject
        <input value={subject} onChange={(e) => setSubject(e.target.value)} />
      </label>
      <label>
        Draft
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} />
      </label>
    </section>
  );
}