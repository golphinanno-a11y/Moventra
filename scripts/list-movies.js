const fs = require('fs');

const mock = fs.readFileSync('./src/lib/data/mock-actors.ts', 'utf8');
const titles = Array.from(new Set([...mock.matchAll(/title:\s*"([^"]+)"/g)].map(m => m[1])));
console.log('Total movie titles found:', titles.length);
console.log(JSON.stringify(titles, null, 2));
