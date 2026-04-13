require('dotenv').config();
const buildApp = require('./app');

const start = async () => {
  try {
    const app = await buildApp();

    await app.listen({
      port: process.env.PORT || 5000,
      host: '0.0.0.0'
    });

    console.log(`API Gateway corriendo en puerto ${process.env.PORT || 5000}`);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

start();