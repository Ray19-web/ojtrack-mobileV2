export const C = {
  navy: '#103B78', navyDeep: '#0C2F63', gold: '#F5A623', onNavy: '#FFFFFF',
  bg: '#F3F4F6', surface: '#FFFFFF', surface2: '#E8EEF6', line: '#E3E3E3', line2: '#CDD3DC',
  text: '#152642', muted: '#6B7C93', success: '#059669', danger: '#DC2626',
  warn: '#B26A00', info: '#103B78', // warn = readable amber for text on white
};

export const TONES = {
  ok: { fg: C.success, bg: 'rgba(5,150,105,0.10)', ic: 'check' },
  warn: { fg: C.warn, bg: 'rgba(245,166,35,0.16)', ic: 'clock' },
  bad: { fg: C.danger, bg: 'rgba(220,38,38,0.09)', ic: 'alert-circle' },
  info: { fg: C.navy, bg: C.surface2, ic: 'activity' },
  mute: { fg: C.muted, bg: '#EEF0F3', ic: 'minus' },
};
