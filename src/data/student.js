// Mock data for the UI preview. Replace with API calls when a backend exists.

export const STUDENT = { name: 'Juan Dela Cruz', id: '2022-01234', program: 'BSIT', year: '4th Year', status: 'ongoing', required: 486, rendered: 312, company: 'Acme Tech Solutions', supervisor: 'Engr. Paolo Reyes', coordinator: 'Prof. Maria Santos', term: 'A.Y. 2026–2027 · 1st Sem' };

export const ONBOARD = [
  { id: 'o1', title: 'Memorandum of Agreement', status: 'approved', files: ['moa_signed.pdf'], history: [{ label: 'Revision 1', note: 'Submitted Oct 2 · Approved Oct 4' }] },
  { id: 'o2', title: 'Parent / Guardian Consent', status: 'returned', files: ['consent.pdf'], remarks: 'Signature is missing on page 2. Please re-upload.', history: [{ label: 'Revision 1', note: 'Submitted Oct 3 · Returned Oct 5' }] },
  { id: 'o3', title: 'Medical Certificate', status: 'pending', files: ['medcert.jpg'], history: [{ label: 'Revision 1', note: 'Submitted Nov 17 · Awaiting review' }] },
  { id: 'o4', title: 'Resume / CV', status: 'draft', files: [], history: [] },
];

export const REQS = [
  { id: 'r1', title: 'Weekly Accomplishment Form', due: '2026-11-22', status: 'draft', files: [], history: [], info: 'Fill in tasks done this week and have it signed by your supervisor.' },
  { id: 'r2', title: 'Company Profile Write-up', due: '2026-11-15', status: 'draft', files: [], history: [], info: 'One page: history, products and services of your host company.' },
  { id: 'r3', title: 'Midterm Narrative', due: '2026-11-10', status: 'approved', files: ['midterm.pdf'], history: [{ label: 'Revision 1', note: 'Submitted Nov 8 · Approved Nov 10' }], info: 'Narrative of your first half of training.' },
  { id: 'r4', title: 'Supervisor Feedback Sheet', due: '2026-11-25', status: 'pending', files: ['feedback.pdf'], history: [{ label: 'Revision 1', note: 'Submitted Nov 18 · Awaiting review' }], info: 'Signed feedback sheet from your supervisor.' },
  { id: 'r5', title: 'Skills Self-Assessment', due: '2026-11-12', status: 'returned', files: ['skills.pdf'], remarks: 'Please rate all 12 skill areas.', history: [{ label: 'Revision 1', note: 'Submitted Nov 9 · Returned Nov 11' }], info: 'Rate yourself across the 12 listed skill areas.' },
  { id: 'r6', title: 'OJT Orientation Reflection', due: '2026-10-20', status: 'approved', files: ['reflection.pdf'], history: [{ label: 'Revision 1', note: 'Submitted Oct 18 · Approved Oct 19' }], info: 'Short reflection on the orientation.' },
];

export const REPORTS = [
  { id: 'p1', title: 'Monthly Narrative — November', due: '2026-11-30', status: 'draft', files: [], history: [], info: 'Summarize tasks, learnings and challenges (min. 2 pages). Attach supporting photos.' },
  { id: 'p2', title: 'Monthly Narrative — October', due: '2026-10-31', status: 'approved', files: ['oct_report.pdf'], history: [{ label: 'Revision 1', note: 'Submitted Oct 30 · Approved Nov 2' }], info: 'Same format as previous months.' },
  { id: 'p3', title: 'Company Process Flow Diagram', due: '2026-11-12', status: 'returned', files: ['flow.png'], remarks: 'Include the QA step between build and release.', history: [{ label: 'Revision 1', note: 'Submitted Nov 11 · Returned Nov 13' }], info: 'Diagram the workflow of your host team.' },
];

export const JOURNALS = [
  { id: 'j1', date: '2026-11-18', text: 'Configured staging server and documented deployment steps.', hours: 8, proofs: 3, status: 'pending' },
  { id: 'j2', date: '2026-11-17', text: 'Fixed responsive layout bugs on the HR portal.', hours: 8, proofs: 2, status: 'approved' },
  { id: 'j3', date: '2026-11-14', text: 'Wrote API tests for the attendance module.', hours: 6, proofs: 1, status: 'returned', remarks: 'Add more detail on the test cases written.' },
];

export const DTR = [
  { date: '2026-11-18', am: true, pm: true, hours: 8 }, { date: '2026-11-17', am: true, pm: true, hours: 8 },
  { date: '2026-11-16', am: true, pm: false, hours: 4 }, { date: '2026-11-13', am: true, pm: true, hours: 8 },
  { date: '2026-11-12', am: false, pm: false, hours: 0 },
];

export const S_EVALS = [
  { id: 'e1', title: 'Mid-Term Performance Evaluation', by: 'Engr. Paolo Reyes', date: '2026-11-12', mode: 'Percentage', score: '92%', remarks: 'Reliable, a fast learner, and communicates well with the team.' },
  { id: 'e2', title: 'Orientation Assessment', by: 'Engr. Paolo Reyes', date: '2026-10-05', mode: 'Point-based', score: '45 / 50', remarks: 'Great start. Keep asking questions.' },
];

export const COMPILE0 = [{ id: 'm1', label: 'September 2026', state: 'open' }, { id: 'm2', label: 'October 2026', state: 'submitted' }, { id: 'm3', label: 'November 2026', state: 'inprogress' }];
