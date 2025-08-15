module.exports = {
  apps: [{
    name: "nextjs-prod",
    script: "npm",
    args: "run start",
    instances: "max",
    exec_mode: "cluster"
  }]
};