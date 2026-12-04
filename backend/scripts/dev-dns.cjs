const dns = require('node:dns');
const { loadEnvConfig } = require('@next/env');

loadEnvConfig(process.cwd());

const dnsServers = (process.env.MONGODB_DNS_SERVERS || '')
  .split(',')
  .map((server) => server.trim())
  .filter(Boolean);

if (dnsServers.length > 0) {
  dns.setServers(dnsServers);
}
