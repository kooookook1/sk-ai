/**
 * ZERO Hacking Hub - Advanced Chat Server v2.0
 * 
 * A comprehensive real-time chat system with advanced features including:
 * - Database integration with MongoDB
 * - Redis for caching and session management
 * - Advanced file processing and media handling
 * - Real-time messaging with mentions and reactions
 * - User profiles and direct messaging
 * - Room management and moderation
 * - Event-driven architecture
 */

const express = require('express');
const path = require('path');
const compression = require('compression');
const helmet = require('helmet');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const mongoose = require('mongoose');
const Redis = require('ioredis');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const rateLimit = require('express-rate-limit');
const cron = require('node-cron');
const winston = require('winston');
require('dotenv').config();

// Import models
const User = require('./models/User');
const Message = require('./models/Message');
const Room = require('./models/Room');
const Session = require('./models/Session');

// Import services
const EventService = require('./services/EventService');
const ChatService = require('./services/ChatService');
const FileService = require('./services/FileService');

// Initialize Express app and HTTP server
const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 12000;

// Initialize Redis
const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD,
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3
});

// Configure logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'chat-server' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/zero-chat', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
})
.then(() => {
  logger.info('Connected to MongoDB');
})
.catch((error) => {
  logger.error('MongoDB connection error:', error);
  process.exit(1);
});

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply middleware
app.use(compression());
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com", "https://cdn.socket.io"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://cdnjs.cloudflare.com", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
      imgSrc: ["'self'", "data:", "https://via.placeholder.com", "blob:", "https://api.dicebear.com"],
      connectSrc: ["'self'", "ws:", "wss:"],
      mediaSrc: ["'self'", "blob:"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: []
    }
  }
}));
app.use(cors());
app.use(limiter);
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Create uploads directory if it doesn't exist
const fs = require('fs');
const uploadDirs = ['uploads', 'uploads/thumbnails', 'uploads/previews', 'uploads/temp', 'logs'];
uploadDirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Serve static files
app.use(express.static(path.join(__dirname, './')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Socket.IO connection handling
io.on('connection', async (socket) => {
  logger.info(`User connected: ${socket.id}`);
  
  let currentUser = null;
  let currentSession = null;

  try {
    // Create or get user
    const guestId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    currentUser = await User.createGuestUser();
    
    // Create session
    currentSession = new Session({
      sessionId: uuidv4(),
      userId: currentUser.userId,
      socketId: socket.id,
      device: {
        userAgent: socket.handshake.headers['user-agent'],
        ip: socket.handshake.address,
        language: socket.handshake.headers['accept-language']?.split(',')[0] || 'ar'
      }
    });
    await currentSession.save();

    // Update user status
    currentUser.status = 'online';
    currentUser.currentSession.socketId = socket.id;
    await currentUser.save();

    // Join default room
    const defaultRoom = await Room.findOne({ roomId: 'general' });
    if (defaultRoom) {
      await ChatService.joinRoom(currentUser, 'general');
      socket.join('general');
    }

    // Send user info and available rooms
    socket.emit('userInfo', {
      userId: currentUser.userId,
      username: currentUser.username,
      displayName: currentUser.displayName,
      avatar: currentUser.avatar,
      role: currentUser.role,
      permissions: currentUser.permissions
    });

    // Send available rooms
    const rooms = await Room.findPublicRooms();
    socket.emit('availableRooms', rooms);

    // Send recent messages for current room
    const messages = await ChatService.getRoomMessages('general', 50);
    socket.emit('recentMessages', messages);

    // Notify others about new user
    socket.to('general').emit('userJoined', {
      userId: currentUser.userId,
      username: currentUser.username,
      displayName: currentUser.displayName,
      avatar: currentUser.avatar
    });

    // Publish user connected event
    await EventService.userConnected(currentUser);

  } catch (error) {
    logger.error('Connection setup error:', error);
    socket.disconnect();
    return;
  }

  // Handle text messages
  socket.on('sendMessage', async (data) => {
    try {
      if (!currentUser) return;

      const message = await ChatService.sendMessage({
        content: data.content,
        type: data.type || 'text',
        roomId: data.roomId || 'general',
        roomType: data.roomType || 'public',
        isDirectMessage: data.isDirectMessage || false,
        recipientId: data.recipientId,
        threadId: data.threadId,
        replyTo: data.replyTo,
        selfDestructDuration: data.selfDestructDuration,
        mentions: data.mentions
      }, currentUser);

      // Emit to room
      io.to(message.context.roomId).emit('newMessage', message);

      // Handle mentions
      if (message.mentions.length > 0) {
        for (const mention of message.mentions) {
          const mentionedUser = await User.findOne({ username: mention.username });
          if (mentionedUser) {
            io.to(mentionedUser.currentSession?.socketId).emit('mention', {
              messageId: message.messageId,
              sender: message.sender,
              content: message.content,
              roomId: message.context.roomId
            });
          }
        }
      }

    } catch (error) {
      logger.error('Send message error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Handle file uploads
  socket.on('uploadFile', async (data) => {
    try {
      if (!currentUser) return;

      // Validate file
      const validationErrors = FileService.validateFileUpload(data.file, currentUser);
      if (validationErrors.length > 0) {
        socket.emit('uploadError', { errors: validationErrors });
        return;
      }

      // Upload file
      const fileRecord = await FileService.uploadFile(data.file, currentUser, data.roomId, {
        isPublic: data.isPublic !== false,
        isTemporary: data.isTemporary || false,
        expiresAt: data.expiresAt
      });

      // Create message with file
      const message = await ChatService.sendMessage({
        content: data.fileName || 'ملف مرفوع',
        type: 'file',
        roomId: data.roomId || 'general',
        media: {
          files: [{
            fileId: fileRecord.fileId,
            fileName: fileRecord.originalName,
            fileUrl: fileRecord.fileUrl,
            fileType: fileRecord.mimeType,
            fileSize: fileRecord.fileSize,
            thumbnailUrl: fileRecord.media?.thumbnailUrl
          }]
        }
      }, currentUser);

      // Emit to room
      io.to(message.context.roomId).emit('newMessage', message);

    } catch (error) {
      logger.error('File upload error:', error);
      socket.emit('uploadError', { message: 'Failed to upload file' });
    }
  });

  // Handle voice messages
  socket.on('uploadVoice', async (data) => {
    try {
      if (!currentUser) return;

      // Convert base64 to buffer
      const audioBuffer = Buffer.from(data.audioData, 'base64');
      const file = {
        buffer: audioBuffer,
        originalname: 'voice-message.wav',
        mimetype: 'audio/wav',
        size: audioBuffer.length
      };

      // Upload voice file
      const fileRecord = await FileService.uploadFile(file, currentUser, data.roomId, {
        isTemporary: true,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
      });

      // Create message with voice
      const message = await ChatService.sendMessage({
        content: 'رسالة صوتية',
        type: 'voice',
        roomId: data.roomId || 'general',
        media: {
          files: [{
            fileId: fileRecord.fileId,
            fileName: fileRecord.originalName,
            fileUrl: fileRecord.fileUrl,
            fileType: fileRecord.mimeType,
            fileSize: fileRecord.fileSize,
            duration: data.duration
          }]
        }
      }, currentUser);

      // Emit to room
      io.to(message.context.roomId).emit('newMessage', message);

    } catch (error) {
      logger.error('Voice upload error:', error);
      socket.emit('uploadError', { message: 'Failed to upload voice message' });
    }
  });

  // Handle typing indicator
  socket.on('typing', async (data) => {
    try {
      if (!currentUser) return;

      const roomId = data.roomId || 'general';
      
      if (data.isTyping) {
        await ChatService.startTyping(currentUser, roomId);
        socket.to(roomId).emit('userTyping', {
          userId: currentUser.userId,
          username: currentUser.username,
          displayName: currentUser.displayName,
          roomId
        });
      } else {
        await ChatService.stopTyping(currentUser, roomId);
        socket.to(roomId).emit('userStoppedTyping', {
          userId: currentUser.userId,
          roomId
        });
      }
    } catch (error) {
      logger.error('Typing indicator error:', error);
    }
  });

  // Handle room switching
  socket.on('joinRoom', async (data) => {
    try {
      if (!currentUser) return;

      const { roomId } = data;
      
      // Leave current room
      if (currentSession.currentRoom?.roomId) {
        socket.leave(currentSession.currentRoom.roomId);
        await ChatService.leaveRoom(currentUser, currentSession.currentRoom.roomId);
      }

      // Join new room
      await ChatService.joinRoom(currentUser, roomId);
      socket.join(roomId);

      // Send room messages
      const messages = await ChatService.getRoomMessages(roomId, 50);
      socket.emit('roomMessages', messages);

      // Notify room about new user
      socket.to(roomId).emit('userJoined', {
        userId: currentUser.userId,
        username: currentUser.username,
        displayName: currentUser.displayName,
        avatar: currentUser.avatar
      });

    } catch (error) {
      logger.error('Join room error:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  });

  // Handle message reactions
  socket.on('addReaction', async (data) => {
    try {
      if (!currentUser) return;

      const { messageId, emoji } = data;
      const message = await ChatService.addReaction(messageId, emoji, currentUser);

      // Emit to room
      io.to(message.context.roomId).emit('messageReaction', {
        messageId,
        emoji,
        userId: currentUser.userId,
        username: currentUser.username,
        displayName: currentUser.displayName,
        action: 'add'
      });

    } catch (error) {
      logger.error('Add reaction error:', error);
      socket.emit('error', { message: 'Failed to add reaction' });
    }
  });

  // Handle message replies
  socket.on('replyToMessage', async (data) => {
    try {
      if (!currentUser) return;

      const replyMessage = await ChatService.replyToMessage(data.messageId, {
        content: data.content,
        roomId: data.roomId || 'general'
      }, currentUser);

      // Emit to room
      io.to(replyMessage.context.roomId).emit('newMessage', replyMessage);

    } catch (error) {
      logger.error('Reply error:', error);
      socket.emit('error', { message: 'Failed to reply to message' });
    }
  });

  // Handle direct messages
  socket.on('sendDirectMessage', async (data) => {
    try {
      if (!currentUser) return;

      const recipient = await User.findOne({ userId: data.recipientId });
      if (!recipient) {
        socket.emit('error', { message: 'User not found' });
        return;
      }

      // Check if recipient can receive messages
      if (!recipient.canReceiveMessageFrom(currentUser.userId)) {
        socket.emit('error', { message: 'Cannot send message to this user' });
        return;
      }

      const message = await ChatService.sendMessage({
        content: data.content,
        type: data.type || 'text',
        isDirectMessage: true,
        recipientId: data.recipientId
      }, currentUser);

      // Emit to sender and recipient
      socket.emit('newDirectMessage', message);
      if (recipient.currentSession?.socketId) {
        io.to(recipient.currentSession.socketId).emit('newDirectMessage', message);
      }

    } catch (error) {
      logger.error('Direct message error:', error);
      socket.emit('error', { message: 'Failed to send direct message' });
    }
  });

  // Handle user info updates
  socket.on('updateUserInfo', async (data) => {
    try {
      if (!currentUser) return;

      if (data.displayName) {
        currentUser.displayName = data.displayName;
      }
      if (data.avatar) {
        currentUser.avatar = data.avatar;
      }
      if (data.bio) {
        currentUser.bio = data.bio;
      }

      await currentUser.save();

      // Notify all rooms user is in
      const userRooms = await Room.findUserRooms(currentUser.userId);
      for (const room of userRooms) {
        io.to(room.roomId).emit('userUpdated', {
          userId: currentUser.userId,
          username: currentUser.username,
          displayName: currentUser.displayName,
          avatar: currentUser.avatar
        });
      }

    } catch (error) {
      logger.error('Update user info error:', error);
      socket.emit('error', { message: 'Failed to update user info' });
    }
  });

  // Handle disconnect
  socket.on('disconnect', async () => {
    try {
      logger.info(`User disconnected: ${socket.id}`);

      if (currentUser && currentSession) {
        // Update user status
        currentUser.status = 'offline';
        currentUser.lastSeen = new Date();
        await currentUser.save();

        // Update session
        await currentSession.disconnect();

        // Leave current room
        if (currentSession.currentRoom?.roomId) {
          const room = await Room.findOne({ roomId: currentSession.currentRoom.roomId });
          if (room) {
            await ChatService.leaveRoom(currentUser, room.roomId);
            socket.to(room.roomId).emit('userLeft', {
              userId: currentUser.userId,
              username: currentUser.username,
              displayName: currentUser.displayName
            });
          }
        }

        // Publish user disconnected event
        await EventService.userDisconnected(currentUser);
      }

    } catch (error) {
      logger.error('Disconnect error:', error);
    }
  });
});

// API Routes

// File upload endpoint
app.post('/api/upload', multer().single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Create temporary user for upload
    const tempUser = {
      userId: req.headers['user-id'] || 'temp',
      username: req.headers['username'] || 'temp',
      displayName: req.headers['display-name'] || 'Temporary User',
      role: 'user'
    };

    const fileRecord = await FileService.uploadFile(req.file, tempUser, req.body.roomId, {
      isPublic: req.body.isPublic !== 'false',
      isTemporary: req.body.isTemporary === 'true',
      expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : null
    });

    res.json({
      success: true,
      file: fileRecord
    });

  } catch (error) {
    logger.error('File upload API error:', error);
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Get chat statistics
app.get('/api/chat-stats', async (req, res) => {
  try {
    const stats = await ChatService.getChatStats();
    res.json(stats);
  } catch (error) {
    logger.error('Chat stats error:', error);
    res.status(500).json({ error: 'Failed to get statistics' });
  }
});

// Get room messages
app.get('/api/rooms/:roomId/messages', async (req, res) => {
  try {
    const { roomId } = req.params;
    const { limit = 50, offset = 0 } = req.query;
    
    const messages = await ChatService.getRoomMessages(roomId, parseInt(limit), parseInt(offset));
    res.json(messages);
  } catch (error) {
    logger.error('Get room messages error:', error);
    res.status(500).json({ error: 'Failed to get messages' });
  }
});

// Search messages
app.get('/api/search', async (req, res) => {
  try {
    const { q, roomId, userId, type, limit = 50, offset = 0 } = req.query;
    
    if (!q) {
      return res.status(400).json({ error: 'Search query required' });
    }

    const messages = await ChatService.searchMessages(q, {
      roomId,
      userId,
      type,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    res.json(messages);
  } catch (error) {
    logger.error('Search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Get user mentions
app.get('/api/users/:userId/mentions', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 20 } = req.query;
    
    const mentions = await ChatService.getUserMentions(userId, parseInt(limit));
    res.json(mentions);
  } catch (error) {
    logger.error('Get mentions error:', error);
    res.status(500).json({ error: 'Failed to get mentions' });
  }
});

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Handle 404
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'index.html'));
});

// Scheduled tasks
cron.schedule('0 */5 * * * *', async () => {
  try {
    // Cleanup expired messages
    await ChatService.cleanupExpiredMessages();
    
    // Cleanup expired files
    await FileService.cleanupExpiredFiles();
    
    // Cleanup inactive sessions
    await Session.cleanupInactiveSessions();
    
    logger.info('Scheduled cleanup completed');
  } catch (error) {
    logger.error('Scheduled cleanup error:', error);
  }
});

// Performance monitoring
cron.schedule('*/30 * * * * *', async () => {
  try {
    const stats = await ChatService.getChatStats();
    const performanceData = {
      cpu: process.cpuUsage(),
      memory: process.memoryUsage(),
      connections: io.engine.clientsCount,
      responseTime: Date.now(),
      ...stats
    };
    
    await EventService.systemPerformance(performanceData);
  } catch (error) {
    logger.error('Performance monitoring error:', error);
  }
});

// Start server
server.listen(PORT, '0.0.0.0', () => {
  logger.info(`🚀 ZERO Hacking Hub Advanced Chat Server v2.0 running at:`);
  logger.info(`   Local: http://localhost:${PORT}`);
  logger.info(`   Network: http://192.168.1.108:${PORT}`);
  logger.info(`   Network: http://172.28.112.1:${PORT}`);
  logger.info(`   Network: http://192.168.56.1:${PORT}`);
  logger.info(`   Database: Connected`);
  logger.info(`   Redis: Connected`);
  logger.info(`   Chat System: Advanced features enabled`);
  logger.info('Press Ctrl+C to stop the server');
});

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  
  try {
    // Close all connections
    await mongoose.connection.close();
    await redis.quit();
    await EventService.cleanup();
    
    server.close(() => {
      logger.info('Server closed');
  process.exit(0);
});
  } catch (error) {
    logger.error('Shutdown error:', error);
    process.exit(1);
  }
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received. Shutting down gracefully...');
  
  try {
    // Close all connections
    await mongoose.connection.close();
    await redis.quit();
    await EventService.cleanup();
    
    server.close(() => {
      logger.info('Server closed');
  process.exit(0);
    });
  } catch (error) {
    logger.error('Shutdown error:', error);
    process.exit(1);
  }
});

// Error handling
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});