const fs = require('fs');
const path = require('path');
const home = fs.readFileSync('src/components/Home.jsx', 'utf8');
console.log('current length:', home.length);
