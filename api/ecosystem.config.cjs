module.exports = {
  apps: [
    {
      name: "cinenations-api",
      cwd: __dirname,
      script: "src/server.mjs",
      exec_mode: "fork",
      instances: 1,
      autorestart: true,
      max_memory_restart: "300M",
      env: {
        NODE_ENV: "production",
        API_HOST: "127.0.0.1",
        API_PORT: "4100",
      },
    },
    {
      name: "cinenations-bots",
      cwd: __dirname,
      script: "scripts/bot-manager.mjs",
      exec_mode: "fork",
      instances: 1,
      autorestart: true,
      max_memory_restart: "160M",
      env: {
        NODE_ENV: "production",
        BOT_API_BASE_URL: "http://127.0.0.1:4100",
      },
    },
  ],
};
