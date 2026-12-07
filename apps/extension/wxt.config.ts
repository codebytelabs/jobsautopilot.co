import { defineConfig } from 'wxt';

const ATS_HOSTS = [
  'https://boards.greenhouse.io/*',
  'https://job-boards.greenhouse.io/*',
  'https://jobs.lever.co/*',
  'https://jobs.ashbyhq.com/*',
  'https://*.myworkdayjobs.com/*',
  'https://jobs.smartrecruiters.com/*',
  'https://*.recruitee.com/*',
  'https://*.jobs.personio.com/*',
  'https://*.jobs.personio.de/*',
] as const;

export default defineConfig({
  manifest: {
    name: 'JobsAutopilot',
    icons: {
      16: 'icon-16.png',
      32: 'icon-32.png',
      48: 'icon-48.png',
      128: 'icon-128.png',
    },
    permissions: ['storage', 'activeTab', 'sidePanel', 'scripting'],
    host_permissions: [...ATS_HOSTS],
    optional_host_permissions: ['https://*/*'],
    content_security_policy: {
      extension_pages: "script-src 'self'; object-src 'self'",
    },
  },
});