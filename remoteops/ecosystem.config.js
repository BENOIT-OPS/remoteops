module.exports = {
  apps: [
    {
      name: "remoteops-api",
      cwd: "/var/www/remoteops/services/api-server",
      script: "dist/main.js",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        PORT: 8040,
      },
    },
  ],
};
