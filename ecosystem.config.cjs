// pm2 settings for running the store on the EC2 server. See
// docs/next-port/cutover.md. There are no secrets here: Next.js reads them from
// .env.production.local in this folder.
//
//   pm2 start ecosystem.config.cjs && pm2 save
module.exports = {
  apps: [
    {
      name: 'school-store',
      cwd: __dirname,
      script: 'node_modules/next/dist/bin/next',
      // The port nginx forwards to. 8087 is the legacy app's default; use the
      // port your nginx config already points at.
      args: 'start -p 8087',
      exec_mode: 'fork',
      instances: 1,
      env: { NODE_ENV: 'production', TZ: 'America/Chicago' },
      // The app uses about 250 MB. Restart it if it ever grows far past that,
      // since the server has little memory to spare.
      max_memory_restart: '500M',
    },
  ],
};
