import connectDB from './config/database.js';
import app from './app.js';
import { config } from './config/env.js';

const startServer = async () => {
  await connectDB();

  const server = app.listen(config.port, () => {
    console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                              ║
║   🚀 Quizify Server Running                                 ║
║                                                              ║
║   Environment: ${config.nodeEnv.padEnd(43)}║
║   Port: ${config.port.toString().padEnd(43)}║
║   Client URL: ${config.clientUrl.padEnd(37)}║
║                                                              ║
╚═══════════════════════════════════════════════════════════════╝
    `);
  });

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (err) => {
    console.error('Unhandled Rejection:', err);
    server.close(() => process.exit(1));
  });

  // Handle uncaught exceptions
  process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    process.exit(1);
  });
};

startServer();