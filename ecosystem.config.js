module.exports = {
  apps: [
    {
      name: "nextjs-prod",
      script: "npm",
      args: "run start",
      cwd: "/var/www/html",
      env: {
        NEXT_PUBLIC_ENV: "production",
        PORT: 3000
      }
    },
    {
      name: "nextjs-dev",
      script: "npm",
      args: "run start-dev",
      cwd: "/var/www/devhtml",
      env: {
        NEXT_PUBLIC_ENV: "development",
        PORT: 3001
      }
    }
  ]
}
