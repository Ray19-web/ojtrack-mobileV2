import React from 'react';
import { MoreScreen } from '../shared/MoreScreen';

export const StudentMore = () => <MoreScreen items={[
  { icon: 'star', label: 'Evaluations', sub: 'Official results and score details', go: 'evaluations' },
  { icon: 'archive', label: 'Monthly compilations', sub: 'Submit attendance and journal snapshot', go: 'compilations' },
  { icon: 'award', label: 'Certificates', sub: 'Issued by your supervisor', go: 'certificates' },
  { icon: 'bell', label: 'Announcements', go: 'announcements' },
  { icon: 'message-circle', label: 'Messages', sub: 'Official conversations', go: 'messages' },
]} />;
