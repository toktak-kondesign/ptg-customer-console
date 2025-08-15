module.exports = {
  apps: [
    {
      name: "nextjs-prod",
      script: "npm",
      args: "run start",
      instances: 1,
      env: {
        PORT: 3000
      }
    },
    {
      name: "nextjs-dev",
      script: "npm",
      args: "run start-dev",
      instances: 1,
      env: {
        PORT: 3001
      }
    }
  ]
};