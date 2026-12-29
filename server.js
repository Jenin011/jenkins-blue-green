const http = require('http');
const port = 3000;
const color = process.env.APP_COLOR || 'unknown';
const version = process.env.APP_VERSION || 'dev';

http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'broken', color, version }));
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end(`Serving broken build from ${color} (version ${version})\n`);
}).listen(port, () => console.log(`Listening on ${port}`));
