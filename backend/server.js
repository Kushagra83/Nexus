import 'dotenv/config';
import http from 'http';
import { Server } from 'socket.io';
import app from './src/app.js';
import connectDB from './src/config/db.js';
import { configureCloudinary } from './src/config/cloudinary.js';
import setupSocket from './src/socket/index.js';
import cron from 'node-cron';
import Notification from './src/models/Notification.js';

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

// Socket.io
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    methods: ['GET', 'POST'],
    credentials: true
  }
});
setupSocket(io);
app.set('io', io);

// Configure Cloudinary
configureCloudinary();

// Connect to Database and start server
connectDB().then(() => {
  server.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
    
    // Background Job: Clean up old read notifications every day at midnight (Phase 12)
    cron.schedule('0 0 * * *', async () => {
      try {
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const result = await Notification.deleteMany({
          isRead: true,
          createdAt: { $lt: thirtyDaysAgo }
        });
        console.log(`[Background Job] Cleaned up ${result.deletedCount} old notifications.`);
      } catch (err) {
        console.error('[Background Job] Error cleaning notifications:', err.message);
      }
    });
  });
}).catch((error) => {
  console.error(`Failed to start server: ${error.message}`);
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  console.error(`Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});
