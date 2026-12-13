// Mock data for the UI preview. Replace with API calls when a backend exists.

export const COMPANIES = [
  { id: 'c1', name: 'Acme Tech Solutions', sup: 'Engr. Paolo Reyes', email: 'supervisor@acmetech.ph', addr: 'Cagayan de Oro City', trainees: 3, status: 'active' },
  { id: 'c2', name: 'Bukidnon Agri Trading', sup: 'Mr. Eddie Salazar', email: 'eddie@bukagri.ph', addr: 'Malaybalay City', trainees: 1, status: 'active' },
  { id: 'c3', name: 'Northern Mindanao Digital', sup: 'Ms. Liza Ramos', email: 'liza@nmdigital.ph', addr: 'Cagayan de Oro City', trainees: 1, status: 'active' },
  { id: 'c4', name: 'Jasaan Learning Hub', sup: 'Mrs. Carla Yap', email: 'carla@jlhub.ph', addr: 'Jasaan, Misamis Oriental', trainees: 1, status: 'inactive' },
];

export const COORDS = [
  { id: 'k1', name: 'Prof. Maria Santos', email: 'coordinator@ustp.edu.ph', programs: ['BSIT', 'BSEntrep'], students: 6 },
  { id: 'k2', name: 'Prof. Lourdes Abad', email: 'labad@ustp.edu.ph', programs: ['BTLED'], students: 0 },
];

export const PROGRAMS = [
  { id: 'g1', code: 'BSIT', name: 'BS Information Technology' }, { id: 'g2', code: 'BSEntrep', name: 'BS Entrepreneurship' },
  { id: 'g3', code: 'BTLED', name: 'BS Technology and Livelihood Education' },
];

export const TERMS = [
  { id: 't1', label: '2026–2027 · 1st Semester', dates: 'Aug 18 – Dec 19, 2026', status: 'active' },
  { id: 't2', label: '2025–2026 · 2nd Semester', dates: 'Jan 12 – May 22, 2026', status: 'closed' },
  { id: 't3', label: '2025–2026 · Summer', dates: '', status: 'closed' },
];

export const ACTIVITY = [
  { id: 'l1', text: 'Created student account 2023-00590', who: 'OJT Administrator', time: 'Today · 10:42 AM', icon: 'user-plus' },
  { id: 'l2', text: 'Assigned Juan Dela Cruz to Acme Tech Solutions', who: 'OJT Administrator', time: 'Today · 9:15 AM', icon: 'briefcase' },
  { id: 'l3', text: 'Approved requirement “Midterm Narrative”', who: 'Prof. Maria Santos', time: 'Yesterday · 4:20 PM', icon: 'check-square' },
  { id: 'l4', text: 'Archived account Rico Navarro', who: 'OJT Administrator', time: 'Nov 17 · 2:05 PM', icon: 'archive' },
  { id: 'l5', text: 'Published announcement “System maintenance”', who: 'OJT Administrator', time: 'Nov 14 · 11:30 AM', icon: 'bell' },
  { id: 'l6', text: 'Activated term 2026–2027 · 1st Semester', who: 'OJT Administrator', time: 'Aug 10 · 8:00 AM', icon: 'calendar' },
];
