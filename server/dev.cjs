const { createContactApp } = require('./contact.cjs');
createContactApp().listen(3001, '0.0.0.0', () => console.log('API de desenvolvimento na porta 3001'));
