require('dotenv').config();
const buildApp = require('./app');

const start = async () => {
  try {
    const app = await buildApp();

    await app.listen({
      port: process.env.PORT || 4000,
      host: '0.0.0.0'
    });

    console.log(`Tickets service corriendo en puerto ${process.env.PORT}`);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

start();