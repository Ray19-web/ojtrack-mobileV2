export const STATUS = {
  approved: ['Approved', 'ok'], pending: ['Pending review', 'warn'], returned: ['Needs revision', 'bad'],
  draft: ['Not submitted', 'mute'], overdue: ['Overdue', 'bad'], active: ['Active', 'ok'],
  inactive: ['Inactive', 'warn'], archived: ['Archived', 'mute'], ongoing: ['Ongoing', 'info'],
  completed: ['Completed', 'ok'], notstarted: ['Not started', 'mute'], published: ['Published', 'ok'],
  unpublished: ['Unpublished', 'mute'], issued: ['Issued', 'ok'], closed: ['Closed', 'mute'],
  submitted: ['Submitted', 'ok'], open: ['Not submitted', 'mute'], inprogress: ['In progress', 'info'],
  waiting: ['Awaiting supervisor', 'warn'],
};
