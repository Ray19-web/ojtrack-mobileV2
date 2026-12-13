// Mock data for the UI preview. Replace with API calls when a backend exists.

export const SUP_TRAINEES = [
  { id: '2022-01234', name: 'Juan Dela Cruz', program: 'BSIT', rendered: 312, required: 486, active: true, evalDone: false },
  { id: '2022-01877', name: 'Angela Mercado', program: 'BSIT', rendered: 486, required: 486, active: true, evalDone: true, coordinator: 'Prof. Maria Santos' },
  { id: '2023-00412', name: 'Dennis Uy', program: 'BSIT', rendered: 120, required: 486, active: true, evalDone: false },
  { id: '2023-00590', name: 'Chloe Tan', program: 'BSIT', rendered: 0, required: 486, active: false, evalDone: false },
];

export const SUP_EVALS = [
  { id: 'se1', title: 'Mid-Term Performance Evaluation', student: 'Juan Dela Cruz', due: '2026-11-30', status: 'draft', crit: ['Quality of work', 'Punctuality & attendance', 'Initiative', 'Teamwork', 'Professional conduct'] },
  { id: 'se2', title: 'Mid-Term Performance Evaluation', student: 'Dennis Uy', due: '2026-11-30', status: 'draft', crit: ['Quality of work', 'Punctuality & attendance', 'Initiative', 'Teamwork', 'Professional conduct'] },
  { id: 'se3', title: 'Final Performance Evaluation', student: 'Angela Mercado', due: '2026-11-10', status: 'completed', crit: [] },
];

export const TPL0 = { org: 'University of Science and Technology of Southern Philippines — Jasaan', title: 'Certificate of Completion', body: 'This is to certify that {student} of {program} has completed {hours} hours of On-the-Job Training at {company}, under the guidance of {coordinator}, on {date}.', sigName: 'Engr. Paolo Reyes', sigPos: 'Company Supervisor', footer: 'Issued through OJTRACK', logo: false };
