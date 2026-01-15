// server/src/server.ts
import app from './app';
import { pool } from './config/database';

const PORT = process.env.PORT || 3000;

// Test database connection
const testDatabaseConnection = async () => {
  try {
    await pool.query('SELECT NOW()');
    console.log('✅ Database connection successful');
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    process.exit(1);
  }
};

// Start server
const startServer = async () => {
  await testDatabaseConnection();

  const server = app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════╗
║                                            ║
║   🏠 PropChain API Server                 ║
║                                            ║
║   Environment: ${process.env.NODE_ENV || 'development'}                   ║
║   Port: ${PORT}                              ║
║   URL: http://localhost:${PORT}              ║
║                                            ║
╚════════════════════════════════════════════╝
    `);
  });

  // Graceful shutdown
  const gracefulShutdown = () => {
    console.log('\n🛑 Received shutdown signal. Closing server gracefully...');
    server.close(() => {
      console.log('✅ Server closed');
      pool.end(() => {
        console.log('✅ Database connection pool closed');
        process.exit(0);
      });
    });

    // Force shutdown after 10 seconds
    setTimeout(() => {
      console.error('⚠️  Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', gracefulShutdown);
  process.on('SIGINT', gracefulShutdown);
};

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});