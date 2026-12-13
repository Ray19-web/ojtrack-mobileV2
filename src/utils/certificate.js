import { TODAY, fmt } from './dates';

export const fill = (txt, d) => txt.replace(/\{(\w+)\}/g, (m, k) => (d[k] != null ? d[k] : m));

export const certData = (t) => ({ student: t.name, program: t.program, company: 'Acme Tech Solutions', coordinator: t.coordinator || 'Prof. Maria Santos', hours: t.required, date: fmt(TODAY) });
