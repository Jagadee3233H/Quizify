import connectDB from "./config/database.js";
import http from "http";
import app from "./app.js";
import { config } from "./config/env.js";
import { initializeSocket, startLiveInactivityMonitor, stopLiveInactivityMonitor } from "./sockets/index.js";
import { seedBuiltInQuizzes } from "./utils/seedBuiltInQuizzes.js";

const startServer = async () => {
  await connectDB();
  try {
    const seedResult = await seedBuiltInQuizzes();
    if (seedResult.created > 0) {
      console.log(`Seeded ${seedResult.created} built-in quizzes (${seedResult.total} total).`);
    }
  } catch (seedErr) {
    console.error("Built-in quiz seeding warning:", seedErr.message);
  }

  const server = http.createServer(app);
  initializeSocket(server);
  startLiveInactivityMonitor();

  server.listen(config.port, () => {
    console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                                                               ║
║   🚀 Quizify Server Running                                   ║  
║                                                               ║
║   Environment: ${config.nodeEnv.padEnd(43)}                   ║
║   Port: ${config.port.toString().padEnd(43)}                  ║
║   Client URL: ${config.clientUrl.padEnd(37)}                  ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
    `);
  });

  // Handle unhandled promise rejections
  process.on("unhandledRejection", (err) => {
    console.error("Unhandled Rejection:", err);
    stopLiveInactivityMonitor();
    server.close(() => process.exit(1));
  });

  // Handle uncaught exceptions
  process.on("uncaughtException", (err) => {
    console.error("Uncaught Exception:", err);
    stopLiveInactivityMonitor();
    process.exit(1);
  });
};

startServer();
