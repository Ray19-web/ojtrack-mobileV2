import React from 'react';
import { MoreScreen } from '../shared/MoreScreen';

export const SupMore = () => <MoreScreen items={[
  { icon: 'star', label: 'Evaluations', sub: '2 to complete', go: 'supEvals' },
  { icon: 'bell', label: 'Announcements', go: 'announcements' },
  { icon: 'message-circle', label: 'Messages', sub: '1 unread', go: 'messages' },
]} />;
