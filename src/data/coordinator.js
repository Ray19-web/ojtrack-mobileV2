// Mock data for the UI preview. Replace with API calls when a backend exists.

export const STUDENTS = [
  { id: '2022-01234', name: 'Juan Dela Cruz', program: 'BSIT', company: 'Acme Tech Solutions', coordinator: 'Prof. Maria Santos', rendered: 312, required: 486, status: 'ongoing' },
  { id: '2022-01877', name: 'Angela Mercado', program: 'BSIT', company: 'Acme Tech Solutions', coordinator: 'Prof. Maria Santos', rendered: 486, required: 486, status: 'completed' },
  { id: '2022-02045', name: 'Ramon Villanueva', program: 'BSEntrep', company: 'Bukidnon Agri Trading', coordinator: 'Prof. Maria Santos', rendered: 140, required: 300, status: 'ongoing' },
  { id: '2022-02311', name: 'Kristine Ocampo', program: 'BSIT', company: 'Northern Mindanao Digital', coordinator: 'Prof. Maria Santos', rendered: 220, required: 486, status: 'ongoing' },
  { id: '2022-02560', name: 'Mark Anthony Lim', program: 'BSEntrep', company: '', coordinator: 'Prof. Maria Santos', rendered: 0, required: 300, status: 'notstarted' },
  { id: '2022-02688', name: 'Pia Gonzales', program: 'BSIT', company: 'Jasaan Learning Hub', coordinator: 'Prof. Maria Santos', rendered: 96, required: 486, status: 'ongoing' },
];

export const QUEUE = {
  req: [
    { id: 'q1', student: 'Juan Dela Cruz', title: 'Supervisor Feedback Sheet', sent: '2026-11-18', files: ['feedback.pdf'], history: [] },
    { id: 'q2', student: 'Kristine Ocampo', title: 'Weekly Accomplishment Form', sent: '2026-11-18', files: ['waf_w3.pdf', 'waf_w3_sig.jpg'], history: [{ label: 'Revision 1', note: 'Returned Nov 12' }] },
    { id: 'q3', student: 'Pia Gonzales', title: 'Company Profile Write-up', sent: '2026-11-17', files: ['profile.docx'], history: [] },
  ],
  rep: [
    { id: 'q4', student: 'Ramon Villanueva', title: 'Monthly Narrative — October', sent: '2026-11-16', files: ['oct.pdf', 'photos.zip'], history: [] },
    { id: 'q5', student: 'Angela Mercado', title: 'Final Report', sent: '2026-11-15', files: ['final.pdf'], history: [] },
  ],
  jrn: [
    { id: 'q6', student: 'Juan Dela Cruz', title: 'Journal · Nov 18', sent: '2026-11-18', files: [], hours: 8, proofs: 3, text: 'Configured staging server and documented deployment steps.', history: [] },
    { id: 'q7', student: 'Pia Gonzales', title: 'Journal · Nov 18', sent: '2026-11-18', files: [], hours: 7, proofs: 2, text: 'Prepared lesson materials and assisted facilitators.', history: [] },
  ],
};

export const REQ_TPL = [
  { id: 'rt1', title: 'Weekly Accomplishment Form', ver: 3, archived: false, info: 'Weekly log signed by supervisor.' },
  { id: 'rt2', title: 'Company Profile Write-up', ver: 1, archived: false, info: 'One-page host company profile.' },
  { id: 'rt3', title: 'Skills Self-Assessment', ver: 2, archived: false, info: 'Rate yourself on 12 skill areas.' },
];

export const REP_TPL = [
  { id: 'pt1', title: 'Monthly Narrative Report', status: 'published', info: 'Tasks, learnings, challenges.' },
  { id: 'pt2', title: 'Final Report', status: 'draft', info: 'Comprehensive end-of-training report.' },
];

export const ASSIGNED = { rt1: ['2022-01234', '2022-01877', '2022-02311'], rt2: ['2022-01234'], rt3: [], pt1: ['2022-01234'], pt2: [] };

export const EVAL_FORMS0 = [
  { id: 'ef1', title: 'Mid-Term Performance Evaluation', mode: 'percent', status: 'published', sent: 3, responses: 2, criteria: [{ label: 'Quality of work', w: '40' }, { label: 'Punctuality', w: '30' }, { label: 'Initiative', w: '30' }] },
  { id: 'ef2', title: 'Final Performance Evaluation', mode: 'points', status: 'draft', sent: 0, responses: 0, criteria: [{ label: 'Quality of work', w: '10' }, { label: 'Teamwork', w: '10' }] },
];

export const EVAL_RESULTS = [
  { student: 'Juan Dela Cruz', by: 'Engr. Paolo Reyes', score: '92%', date: '2026-11-12' },
  { student: 'Angela Mercado', by: 'Engr. Paolo Reyes', score: '96%', date: '2026-11-10' },
  { student: 'Kristine Ocampo', by: 'Ms. Liza Ramos', score: null, date: '' },
];
