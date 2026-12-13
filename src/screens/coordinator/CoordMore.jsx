import React from 'react';
import { MoreScreen } from '../shared/MoreScreen';

export const CoordMore = () => <MoreScreen items={[
  { icon: 'clock', label: 'Attendance', sub: 'Student DTR records & PDF export', go: 'adminAttendance' },
  { icon: 'bar-chart-2', label: 'Reports & Exports', sub: 'Summary & detailed PDF reports', go: 'adminReports' },
  { icon: 'bell', label: 'Announcements', sub: 'Publish and manage', go: 'announcements' },
  { icon: 'message-circle', label: 'Messages', sub: 'Direct & group threads', go: 'messages' },
]} />;
