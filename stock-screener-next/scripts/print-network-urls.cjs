const os = require('os');

const port = process.env.PORT || '3000';
const interfaces = os.networkInterfaces();
const ips = new Set();

Object.values(interfaces).forEach((entries) => {
  (entries || []).forEach((item) => {
    if (item && item.family === 'IPv4' && !item.internal) {
      ips.add(item.address);
    }
  });
});

console.log(`\n  Local:   http://localhost:${port}/`);
if (ips.size === 0) {
  console.log(`  Network: No external IPv4 detected\n`);
} else {
  [...ips].forEach((ip) => {
    console.log(`  Network: http://${ip}:${port}/`);
  });
  console.log('');
}
