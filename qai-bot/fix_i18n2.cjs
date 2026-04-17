const fs = require('fs');
let c = fs.readFileSync('./src/i18n.js', 'utf8');

c = c.replace('}，从不发送到 QAI 服务器。\",', '}');
c = c.replace('a3: "您的密钥仅存储在您的设备上..."', 'a3: "您的密钥仅存储在您的设备上，并且从不发送到 QAI 服务器。"');

fs.writeFileSync('./src/i18n.js', c, 'utf8');
