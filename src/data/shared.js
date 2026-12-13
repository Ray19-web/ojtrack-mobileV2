// Mock data for the UI preview. Replace with API calls when a backend exists.

export const ANN0 = [
  { id: 'n1', title: 'Midterm journal submission', by: 'Prof. Maria Santos', date: '2026-11-17', body: 'Submit all journals up to Nov 15 on or before Nov 22.', aud: 'My students', status: 'published' },
  { id: 'n2', title: 'System maintenance', by: 'OJT Administrator', date: '2026-11-14', body: 'OJTRACK will be unavailable Saturday, 10 PM – 12 AM.', aud: 'Everyone', status: 'published' },
  { id: 'n3', title: 'Certificate release schedule', by: 'OJT Administrator', date: '2026-11-12', body: 'Supervisors may issue certificates once trainees meet all requirements.', aud: 'Supervisors', status: 'published' },
];

export const CONVOS = {
  student: [
    { id: 'c1', name: 'Prof. Maria Santos', type: 'direct', last: 'Please re-upload the signed consent form.', time: '2:10 PM', unread: 2 },
    { id: 'c2', name: 'BSIT OJT 4A', type: 'group', last: 'Reminder: journals are due every Friday.', time: 'Yesterday', unread: 0, members: 24 },
    { id: 'c3', name: 'Engr. Paolo Reyes', type: 'direct', last: 'See you at 8 AM tomorrow.', time: 'Mon', unread: 0 },
  ],
  coordinator: [
    { id: 'c4', name: 'Juan Dela Cruz', type: 'direct', last: 'Sir, I uploaded the feedback sheet.', time: '3:45 PM', unread: 1 },
    { id: 'c5', name: 'BSIT OJT 4A', type: 'group', last: 'Reminder: journals are due every Friday.', time: 'Yesterday', unread: 0, members: 24 },
  ],
  supervisor: [
    { id: 'c6', name: 'Prof. Maria Santos', type: 'direct', last: 'Evaluation forms were sent to your account.', time: '11:20 AM', unread: 1 },
    { id: 'c7', name: 'Juan Dela Cruz', type: 'direct', last: 'Good afternoon, sir. Noted on tomorrow.', time: 'Mon', unread: 0 },
  ],
  admin: [],
};

export const CONTACTS = {
  student: ['Prof. Maria Santos', 'Engr. Paolo Reyes', 'Angela Mercado', 'Dennis Uy'],
  coordinator: ['Juan Dela Cruz', 'Angela Mercado', 'Ramon Villanueva', 'Engr. Paolo Reyes'],
  supervisor: ['Prof. Maria Santos', 'Juan Dela Cruz', 'Angela Mercado', 'Dennis Uy'],
  admin: [],
};

export const NOTIFS = {
  student: [{ t: 'Requirement returned', d: 'Skills Self-Assessment needs revision.', w: '2h ago', u: true }, { t: 'Journal approved', d: 'Your Nov 17 journal was approved.', w: 'Yesterday', u: false }, { t: 'New report assigned', d: 'Monthly Narrative — November is due Nov 30.', w: 'Nov 15', u: false }],
  coordinator: [{ t: 'New submissions', d: '3 requirements are waiting for your review.', w: '1h ago', u: true }, { t: 'Evaluation submitted', d: 'Acme Tech Solutions completed 1 evaluation.', w: 'Yesterday', u: false }],
  supervisor: [{ t: 'Evaluation assigned', d: 'Mid-Term Performance Evaluation is due Nov 30.', w: '3h ago', u: true }, { t: 'Certificate eligible', d: 'Angela Mercado met all certificate requirements.', w: 'Yesterday', u: false }],
  admin: [{ t: 'Account archived', d: 'Rico Navarro was archived.', w: 'Nov 17', u: false }, { t: 'New term active', d: '2026–2027 · 1st Semester is active.', w: 'Aug 10', u: false }],
};
