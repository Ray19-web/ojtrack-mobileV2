// Mock data for the UI preview. Replace with API calls when a backend exists.

export const PASS = 'Ojtrack@2026';

export const ACCOUNTS = [
  { role: 'student', login: '2022-01234', pass: PASS, name: 'Juan Dela Cruz', status: 'active' },
  { role: 'coordinator', login: 'coordinator@ustp.edu.ph', pass: PASS, name: 'Prof. Maria Santos', status: 'active' },
  { role: 'supervisor', login: 'supervisor@acmetech.ph', pass: PASS, name: 'Engr. Paolo Reyes', status: 'active' },
  { role: 'admin', login: 'admin@ustp.edu.ph', pass: PASS, name: 'OJT Administrator', status: 'active' },
  { role: 'coordinator', login: 'inactive@ustp.edu.ph', pass: PASS, name: 'Inactive Demo', status: 'inactive' },
];

export const ACCOUNT_LIST = [
  { id: 'a1', name: 'Juan Dela Cruz', role: 'student', login: '2022-01234', status: 'active' },
  { id: 'a2', name: 'Angela Mercado', role: 'student', login: '2022-01877', status: 'active' },
  { id: 'a3', name: 'Ramon Villanueva', role: 'student', login: '2022-02045', status: 'inactive' },
  { id: 'a4', name: 'Prof. Maria Santos', role: 'coordinator', login: 'coordinator@ustp.edu.ph', status: 'active' },
  { id: 'a5', name: 'Prof. Lourdes Abad', role: 'coordinator', login: 'labad@ustp.edu.ph', status: 'active' },
  { id: 'a6', name: 'Engr. Paolo Reyes', role: 'supervisor', login: 'supervisor@acmetech.ph', status: 'active' },
  { id: 'a7', name: 'Ms. Liza Ramos', role: 'supervisor', login: 'liza@nmdigital.ph', status: 'inactive' },
  { id: 'a8', name: 'Rico Navarro', role: 'student', login: '2021-00988', status: 'archived' },
  { id: 'a9', name: 'Prof. Ernesto Cruz', role: 'coordinator', login: 'ecruz@ustp.edu.ph', status: 'archived' },
];
