// Browse Insight - Default classification rules and constants

export const PRODUCTIVE_DOMAINS = [
  'github.com',
  'gitlab.com',
  'bitbucket.org',
  'stackoverflow.com',
  'stackexchange.com',
  'developer.mozilla.org',
  'docs.google.com',
  'sheets.google.com',
  'slides.google.com',
  'drive.google.com',
  'mail.google.com',
  'calendar.google.com',
  'notion.so',
  'notion.com',
  'figma.com',
  'trello.com',
  'asana.com',
  'jira.atlassian.com',
  'confluence.atlassian.com',
  'slack.com',
  'linear.app',
  'vercel.com',
  'netlify.com',
  'aws.amazon.com',
  'console.cloud.google.com',
  'portal.azure.com',
  'learn.microsoft.com',
  'docs.python.org',
  'reactjs.org',
  'vuejs.org',
  'angular.io',
  'nodejs.org',
  'npmjs.com',
  'pypi.org',
  'medium.com',
  'dev.to',
  'hashnode.dev',
  'coursera.org',
  'udemy.com',
  'edx.org',
  'khanacademy.org',
  'leetcode.com',
  'hackerrank.com',
  'codepen.io',
  'codesandbox.io',
  'replit.com',
  'w3schools.com',
  'digitalocean.com',
  'heroku.com',
  'wikipedia.org',
  'scholar.google.com'
];

export const UNPRODUCTIVE_DOMAINS = [
  'youtube.com',
  'instagram.com',
  'twitter.com',
  'x.com',
  'reddit.com',
  'tiktok.com',
  'facebook.com',
  'fb.com',
  'netflix.com',
  'twitch.tv',
  'discord.com',
  '9gag.com',
  'buzzfeed.com',
  'tumblr.com',
  'pinterest.com',
  'snapchat.com',
  'dailymotion.com',
  'vimeo.com',
  'bilibili.com',
  'webtoons.com',
  'fmkorea.com',
  'dcinside.com',
  'ruliweb.com',
  'namu.wiki',
  'twitch.tv',
  'op.gg',
  'naver.com',
  'daum.net'
];

export const PRODUCTIVE_PATTERNS = [
  /docs?\./i,
  /wiki\./i,
  /learn\./i,
  /developer\./i,
  /api\./i,
  /console\./i,
  /dashboard\./i,
  /admin\./i,
  /portal\./i,
  /cloud\./i
];

export const CATEGORIES = {
  PRODUCTIVE: 'productive',
  UNPRODUCTIVE: 'unproductive',
  NEUTRAL: 'neutral'
};

export const DEFAULT_NOTIFICATION_SETTINGS = {
  enabled: true,
  thresholdMinutes: 30,
  repeat: true,
  repeatIntervalMinutes: 10
};

export const ALARM_NAME = 'browse-insight-check';
export const ALARM_INTERVAL_MINUTES = 1;

export const STORAGE_KEYS = {
  CUSTOM_RULES: 'customRules',
  NOTIFICATION_SETTINGS: 'notification',
  DAILY_STATS_PREFIX: 'stats_',
  TRACKING_STATE: 'trackingState'
};

export const COLORS = {
  productive: '#22c55e',
  unproductive: '#ef4444',
  neutral: '#94a3b8'
};
