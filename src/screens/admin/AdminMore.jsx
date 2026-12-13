import React from 'react';
import { MoreScreen } from '../shared/MoreScreen';

export const AdminMore = () => <MoreScreen items={[
  { icon: 'clock', label: 'Attendance oversight', sub: 'Read-only DTR records', go: 'adminAttendance' },
  { icon: 'clipboard', label: 'Evaluations oversight', sub: 'Forms and responses', go: 'adminEvaluations' },
  { icon: 'award', label: 'Certificates oversight', sub: 'Issued completion records', go: 'adminCertificates' },
  { icon: 'file-text', label: 'Reports oversight', sub: 'Submission status', go: 'adminReports' },
  { icon: 'bell', label: 'Announcements', sub: 'Publish and manage', go: 'announcements' },
  { icon: 'activity', label: 'Activity log', sub: 'Audit trail', go: 'activity' },
]} />;
