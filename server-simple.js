/**
 * ZERO Hacking Hub - Simple Chat Server for Testing
 * 
 * A simplified version of the chat system for testing without database
 */

const express = require('express');
const path = require('path');
const compression = require('compression');
const helmet = require('helmet');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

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

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    const uniqueName = `${Date.now()}-${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow images, videos, documents, audio
    const allowedTypes = /jpeg|jpg|png|gif|mp4|avi|mov|pdf|doc|docx|txt|mp3|wav|zip|rar/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('File type not supported'));
    }
  }
});

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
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
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads', { recursive: true });
}

// Serve static files
app.use(express.static(path.join(__dirname, './')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// In-memory data structures for testing
const chatRooms = {
  general: {
    id: 'general',
    name: 'عام',
    description: 'المحادثة العامة',
    messages: [],
    users: new Set(),
    userCount: 0,
    messageCount: 0
  },
  technical: {
    id: 'technical',
    name: 'تقني',
    description: 'مناقشات تقنية وبرمجة',
    messages: [],
    users: new Set(),
    userCount: 0,
    messageCount: 0
  },
  support: {
    id: 'support',
    name: 'دعم',
    description: 'الدعم الفني والمساعدة',
    messages: [],
    users: new Set(),
    userCount: 0,
    messageCount: 0
  },
  casual: {
    id: 'casual',
    name: 'دردشة حرة',
    description: 'دردشة عادية وترفيهية',
    messages: [],
    users: new Set(),
    userCount: 0,
    messageCount: 0
  }
};

// User management
const users = new Map();
let userCounter = 1;

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);
  
  // Generate unique user ID
  const userId = `user_${userCounter++}_${Date.now()}`;
  const user = {
    id: userId,
    userId: userId,
    socketId: socket.id,
    username: `user${userCounter - 1}`,
    displayName: `مستخدم ${userCounter - 1}`,
    name: `مستخدم ${userCounter - 1}`,
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`,
    currentRoom: 'general',
    isTyping: false,
    isOnline: true,
    joinTime: new Date(),
    role: 'user',
    permissions: ['send_messages', 'upload_files', 'send_voice']
  };
  
  users.set(socket.id, user);
  
  // Join default room
  socket.join('general');
  chatRooms.general.users.add(socket.id);
  chatRooms.general.userCount = chatRooms.general.users.size;
  
  // Send user info and available rooms
  socket.emit('userInfo', user);
  socket.emit('availableRooms', Object.values(chatRooms).map(room => ({
    id: room.id,
    name: room.name,
    description: room.description,
    userCount: room.userCount,
    messageCount: room.messageCount
  })));
  
  // Send recent messages for current room
  socket.emit('recentMessages', chatRooms.general.messages.slice(-50));
  
  // Notify others about new user
  socket.to('general').emit('userJoined', {
    id: user.id,
    userId: user.userId,
    username: user.username,
    name: user.name,
    displayName: user.displayName,
    avatar: user.avatar
  });
  
  // Handle text messages
  socket.on('sendMessage', (data) => {
    const user = users.get(socket.id);
    if (!user) return;
    
    const message = {
      id: uuidv4(),
      messageId: uuidv4(),
      userId: user.id,
      userName: user.displayName,
      userAvatar: user.avatar,
      content: data.content,
      type: data.type || 'text',
      timestamp: new Date(),
      room: user.currentRoom,
      roomId: user.currentRoom,
      reactions: {},
      mentions: extractMentions(data.content),
      context: {
        roomId: user.currentRoom,
        roomType: 'public',
        isDirectMessage: data.isDirectMessage || false,
        recipientId: data.recipientId,
        threadId: data.threadId,
        replyTo: data.replyTo
      },
      sender: {
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar
      }
    };
    
    // Add to room messages
    chatRooms[user.currentRoom].messages.push(message);
    chatRooms[user.currentRoom].messageCount = chatRooms[user.currentRoom].messages.length;
    
    // Keep only last 1000 messages per room
    if (chatRooms[user.currentRoom].messages.length > 1000) {
      chatRooms[user.currentRoom].messages = chatRooms[user.currentRoom].messages.slice(-1000);
    }
    
    // Emit to room
    io.to(user.currentRoom).emit('newMessage', message);
    
    // Handle mentions
    if (message.mentions.length > 0) {
      message.mentions.forEach(mention => {
        // Find user by username and send mention notification
        const mentionedUser = Array.from(users.values()).find(u => u.username === mention.username);
        if (mentionedUser) {
          io.to(mentionedUser.socketId).emit('mention', {
            messageId: message.id,
            sender: message.sender,
            content: message.content,
            roomId: message.context.roomId
          });
        }
      });
    }
  });
  
  // Handle file uploads
  socket.on('uploadFile', (data) => {
    const user = users.get(socket.id);
    if (!user) return;
    
    const message = {
      id: uuidv4(),
      messageId: uuidv4(),
      userId: user.id,
      userName: user.displayName,
      userAvatar: user.avatar,
      content: data.fileName || 'ملف مرفوع',
      fileUrl: data.fileUrl,
      fileType: data.fileType,
      fileSize: data.fileSize,
      type: 'file',
      timestamp: new Date(),
      room: user.currentRoom,
      roomId: user.currentRoom,
      reactions: {},
      sender: {
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar
      },
      media: {
        files: [{
          fileId: uuidv4(),
          fileName: data.fileName,
          fileUrl: data.fileUrl,
          fileType: data.fileType,
          fileSize: data.fileSize
        }]
      }
    };
    
    chatRooms[user.currentRoom].messages.push(message);
    chatRooms[user.currentRoom].messageCount = chatRooms[user.currentRoom].messages.length;
    
    io.to(user.currentRoom).emit('newMessage', message);
  });
  
  // Handle voice messages
  socket.on('uploadVoice', (data) => {
    const user = users.get(socket.id);
    if (!user) return;
    
    const message = {
      id: uuidv4(),
      messageId: uuidv4(),
      userId: user.id,
      userName: user.displayName,
      userAvatar: user.avatar,
      content: 'رسالة صوتية',
      voiceUrl: data.voiceUrl,
      duration: data.duration,
      type: 'voice',
      timestamp: new Date(),
      room: user.currentRoom,
      roomId: user.currentRoom,
      reactions: {},
      sender: {
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar
      }
    };
    
    chatRooms[user.currentRoom].messages.push(message);
    chatRooms[user.currentRoom].messageCount = chatRooms[user.currentRoom].messages.length;
    
    io.to(user.currentRoom).emit('newMessage', message);
  });
  
  // Handle typing indicator
  socket.on('typing', (data) => {
    const user = users.get(socket.id);
    if (!user) return;
    
    user.isTyping = data.isTyping;
    socket.to(user.currentRoom).emit('userTyping', {
      userId: user.id,
      userName: user.displayName,
      username: user.username,
      displayName: user.displayName,
      isTyping: data.isTyping,
      roomId: user.currentRoom
    });
    
    if (!data.isTyping) {
      socket.to(user.currentRoom).emit('userStoppedTyping', {
        userId: user.id,
        roomId: user.currentRoom
      });
    }
  });
  
  // Handle room switching
  socket.on('joinRoom', (data) => {
    const user = users.get(socket.id);
    if (!user || !chatRooms[data.roomId]) return;
    
    // Leave current room
    socket.leave(user.currentRoom);
    chatRooms[user.currentRoom].users.delete(socket.id);
    chatRooms[user.currentRoom].userCount = chatRooms[user.currentRoom].users.size;
    
    // Join new room
    socket.join(data.roomId);
    chatRooms[data.roomId].users.add(socket.id);
    chatRooms[data.roomId].userCount = chatRooms[data.roomId].users.size;
    user.currentRoom = data.roomId;
    
    // Send room messages
    socket.emit('roomMessages', chatRooms[data.roomId].messages.slice(-50));
    
    // Notify room about new user
    socket.to(data.roomId).emit('userJoined', {
      id: user.id,
      userId: user.userId,
      username: user.username,
      name: user.name,
      displayName: user.displayName,
      avatar: user.avatar
    });
  });
  
  // Handle message reactions
  socket.on('addReaction', (data) => {
    const user = users.get(socket.id);
    if (!user) return;
    
    const room = chatRooms[user.currentRoom];
    const message = room.messages.find(m => m.id === data.messageId || m.messageId === data.messageId);
    
    if (message) {
      if (!message.reactions[data.reaction]) {
        message.reactions[data.reaction] = [];
      }
      
      if (!message.reactions[data.reaction].includes(user.id)) {
        message.reactions[data.reaction].push(user.id);
        io.to(user.currentRoom).emit('messageReaction', {
          messageId: data.messageId,
          reaction: data.reaction,
          emoji: data.reaction,
          userId: user.id,
          username: user.username,
          displayName: user.displayName,
          action: 'add'
        });
      }
    }
  });
  
  // Handle reply to message
  socket.on('replyToMessage', (data) => {
    const user = users.get(socket.id);
    if (!user) return;
    
    const originalMessage = chatRooms[user.currentRoom].messages.find(m => m.id === data.messageId || m.messageId === data.messageId);
    if (!originalMessage) return;
    
    const replyMessage = {
      id: uuidv4(),
      messageId: uuidv4(),
      userId: user.id,
      userName: user.displayName,
      userAvatar: user.avatar,
      content: data.content,
      type: 'text',
      timestamp: new Date(),
      room: user.currentRoom,
      roomId: user.currentRoom,
      reactions: {},
      context: {
        roomId: user.currentRoom,
        roomType: 'public',
        threadId: originalMessage.context?.threadId || originalMessage.id,
        replyTo: {
          messageId: originalMessage.id,
          senderName: originalMessage.sender.displayName,
          content: originalMessage.content.substring(0, 100)
        }
      },
      sender: {
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar
      }
    };
    
    chatRooms[user.currentRoom].messages.push(replyMessage);
    chatRooms[user.currentRoom].messageCount = chatRooms[user.currentRoom].messages.length;
    
    io.to(user.currentRoom).emit('newMessage', replyMessage);
  });
  
  // Handle direct messages
  socket.on('sendDirectMessage', (data) => {
    const user = users.get(socket.id);
    if (!user) return;
    
    const recipient = Array.from(users.values()).find(u => u.id === data.recipientId || u.userId === data.recipientId);
    if (!recipient) {
      socket.emit('error', { message: 'المستخدم غير موجود' });
      return;
    }
    
    const dmMessage = {
      id: uuidv4(),
      messageId: uuidv4(),
      userId: user.id,
      userName: user.displayName,
      userAvatar: user.avatar,
      content: data.content,
      type: data.type || 'text',
      timestamp: new Date(),
      reactions: {},
      context: {
        isDirectMessage: true,
        recipientId: data.recipientId,
        roomType: 'direct'
      },
      sender: {
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        avatar: user.avatar
      }
    };
    
    // Send to sender and recipient
    socket.emit('newDirectMessage', dmMessage);
    if (recipient.socketId) {
      io.to(recipient.socketId).emit('newDirectMessage', dmMessage);
    }
  });
  
  // Handle user info updates
  socket.on('updateUserInfo', (data) => {
    const user = users.get(socket.id);
    if (!user) return;
    
    if (data.displayName) user.displayName = data.displayName;
    if (data.name) user.name = data.name;
    if (data.avatar) user.avatar = data.avatar;
    
    io.to(user.currentRoom).emit('userUpdated', {
      id: user.id,
      userId: user.userId,
      username: user.username,
      name: user.name,
      displayName: user.displayName,
      avatar: user.avatar
    });
  });
  
  // Handle disconnect
  socket.on('disconnect', () => {
    const user = users.get(socket.id);
    if (user) {
      user.isOnline = false;
      chatRooms[user.currentRoom].users.delete(socket.id);
      chatRooms[user.currentRoom].userCount = chatRooms[user.currentRoom].users.size;
      
      socket.to(user.currentRoom).emit('userLeft', {
        id: user.id,
        userId: user.userId,
        username: user.username,
        name: user.name,
        displayName: user.displayName
      });
      
      users.delete(socket.id);
    }
    console.log(`User disconnected: ${socket.id}`);
  });
});

// Helper function to extract mentions
function extractMentions(content) {
  const mentions = [];
  const mentionRegex = /@(\w+)/g;
  let match;

  while ((match = mentionRegex.exec(content)) !== null) {
    mentions.push({
      username: match[1],
      position: {
        start: match.index,
        end: match.index + match[0].length
      }
    });
  }

  return mentions;
}

// File upload endpoint
app.post('/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({
      success: true,
      fileUrl: fileUrl,
      fileName: req.file.originalname,
      fileType: req.file.mimetype,
      fileSize: req.file.size
    });
  } catch (error) {
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Voice upload endpoint
app.post('/upload-voice', upload.single('voice'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No voice file uploaded' });
    }
    
    const voiceUrl = `/uploads/${req.file.filename}`;
    res.json({
      success: true,
      voiceUrl: voiceUrl,
      duration: req.body.duration || 0
    });
  } catch (error) {
    res.status(500).json({ error: 'Voice upload failed' });
  }
});

// Get chat statistics
app.get('/api/chat-stats', (req, res) => {
  const stats = {
    totalUsers: users.size,
    rooms: Object.values(chatRooms).map(room => ({
      id: room.id,
      name: room.name,
      userCount: room.userCount,
      messageCount: room.messageCount
    }))
  };
  res.json(stats);
});

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Handle 404
app.use((req, res) => {
  res.status(404).sendFile(path.join(__dirname, 'index.html'));
});

// Start server
server.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 ZERO Hacking Hub Simple Chat Server running at:`);
  console.log(`   Local: http://localhost:${PORT}`);
  console.log(`   Network: http://192.168.1.108:${PORT}`);
  console.log(`   Network: http://172.28.112.1:${PORT}`);
  console.log(`   Network: http://192.168.56.1:${PORT}`);
  console.log(`   Chat System: Simple version for testing`);
  console.log('Press Ctrl+C to stop the server');
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received. Shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
}); 