const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  // Session Info
  sessionId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // User Info
  userId: {
    type: String,
    required: true,
    ref: 'User',
    index: true
  },
  
  // Connection Info
  socketId: {
    type: String,
    required: true,
    unique: true
  },
  
  // Session State
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Current Activity
  currentRoom: {
    roomId: String,
    roomName: String,
    joinedAt: Date
  },
  
  // Typing Status
  typing: {
    isTyping: {
      type: Boolean,
      default: false
    },
    inRoom: String,
    startedAt: Date,
    lastTypingTime: Date
  },
  
  // User Status
  status: {
    online: {
      type: Boolean,
      default: true
    },
    away: {
      type: Boolean,
      default: false
    },
    busy: {
      type: Boolean,
      default: false
    },
    customStatus: String,
    lastActivity: {
      type: Date,
      default: Date.now
    }
  },
  
  // Device Info
  device: {
    userAgent: String,
    ip: String,
    country: String,
    city: String,
    timezone: String,
    language: String,
    platform: String,
    browser: String,
    version: String,
    isMobile: Boolean,
    screenResolution: {
      width: Number,
      height: Number
    }
  },
  
  // Connection Quality
  connection: {
    quality: {
      type: String,
      enum: ['excellent', 'good', 'fair', 'poor'],
      default: 'good'
    },
    latency: Number, // in milliseconds
    bandwidth: Number, // in Mbps
    packetLoss: Number, // percentage
    lastPing: Date
  },
  
  // Session Statistics
  stats: {
    messagesSent: {
      type: Number,
      default: 0
    },
    filesUploaded: {
      type: Number,
      default: 0
    },
    voiceMessages: {
      type: Number,
      default: 0
    },
    reactionsGiven: {
      type: Number,
      default: 0
    },
    roomsVisited: [{
      roomId: String,
      roomName: String,
      firstVisit: Date,
      lastVisit: Date,
      timeSpent: Number // in minutes
    }]
  },
  
  // Session History
  history: {
    connectedAt: {
      type: Date,
      default: Date.now
    },
    disconnectedAt: Date,
    reconnectCount: {
      type: Number,
      default: 0
    },
    lastReconnect: Date,
    totalOnlineTime: {
      type: Number,
      default: 0 // in minutes
    }
  },
  
  // Session Settings
  settings: {
    autoAway: {
      enabled: {
        type: Boolean,
        default: true
      },
      timeout: {
        type: Number,
        default: 5 // minutes
      }
    },
    notifications: {
      enabled: {
        type: Boolean,
        default: true
      },
      sound: {
        type: Boolean,
        default: true
      }
    }
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
sessionSchema.index({ userId: 1, isActive: 1 });
sessionSchema.index({ 'currentRoom.roomId': 1 });
sessionSchema.index({ 'status.lastActivity': -1 });
sessionSchema.index({ 'history.connectedAt': -1 });

// Virtual for session duration
sessionSchema.virtual('sessionDuration').get(function() {
  const endTime = this.history.disconnectedAt || new Date();
  return Math.floor((endTime - this.history.connectedAt) / 1000 / 60); // in minutes
});

// Virtual for is away
sessionSchema.virtual('isAway').get(function() {
  if (!this.settings.autoAway.enabled) return false;
  
  const awayTimeout = this.settings.autoAway.timeout * 60 * 1000; // convert to milliseconds
  const lastActivity = this.status.lastActivity;
  
  return (Date.now() - lastActivity) > awayTimeout;
});

// Instance methods
sessionSchema.methods.updateActivity = function() {
  this.status.lastActivity = new Date();
  this.updatedAt = new Date();
  return this.save();
};

sessionSchema.methods.joinRoom = function(roomId, roomName) {
  this.currentRoom = {
    roomId,
    roomName,
    joinedAt: new Date()
  };
  
  // Update room visit history
  const existingVisit = this.stats.roomsVisited.find(r => r.roomId === roomId);
  if (existingVisit) {
    existingVisit.lastVisit = new Date();
  } else {
    this.stats.roomsVisited.push({
      roomId,
      roomName,
      firstVisit: new Date(),
      lastVisit: new Date(),
      timeSpent: 0
    });
  }
  
  return this.save();
};

sessionSchema.methods.leaveRoom = function() {
  if (this.currentRoom) {
    // Calculate time spent in room
    const timeSpent = Math.floor((Date.now() - this.currentRoom.joinedAt) / 1000 / 60);
    const roomVisit = this.stats.roomsVisited.find(r => r.roomId === this.currentRoom.roomId);
    if (roomVisit) {
      roomVisit.timeSpent += timeSpent;
    }
    
    this.currentRoom = null;
  }
  
  return this.save();
};

sessionSchema.methods.startTyping = function(roomId) {
  this.typing = {
    isTyping: true,
    inRoom: roomId,
    startedAt: new Date(),
    lastTypingTime: new Date()
  };
  return this.save();
};

sessionSchema.methods.stopTyping = function() {
  this.typing = {
    isTyping: false,
    inRoom: null,
    startedAt: null,
    lastTypingTime: null
  };
  return this.save();
};

sessionSchema.methods.updateTyping = function() {
  if (this.typing.isTyping) {
    this.typing.lastTypingTime = new Date();
  }
  return this.save();
};

sessionSchema.methods.setStatus = function(status, customStatus = '') {
  this.status = {
    online: status === 'online',
    away: status === 'away',
    busy: status === 'busy',
    customStatus,
    lastActivity: new Date()
  };
  return this.save();
};

sessionSchema.methods.updateConnectionQuality = function(quality, latency, bandwidth, packetLoss) {
  this.connection = {
    quality,
    latency,
    bandwidth,
    packetLoss,
    lastPing: new Date()
  };
  return this.save();
};

sessionSchema.methods.incrementMessageCount = function() {
  this.stats.messagesSent += 1;
  return this.save();
};

sessionSchema.methods.incrementFileCount = function() {
  this.stats.filesUploaded += 1;
  return this.save();
};

sessionSchema.methods.incrementVoiceCount = function() {
  this.stats.voiceMessages += 1;
  return this.save();
};

sessionSchema.methods.incrementReactionCount = function() {
  this.stats.reactionsGiven += 1;
  return this.save();
};

sessionSchema.methods.disconnect = function() {
  this.isActive = false;
  this.history.disconnectedAt = new Date();
  this.history.totalOnlineTime = this.sessionDuration;
  return this.save();
};

sessionSchema.methods.reconnect = function(newSocketId) {
  this.socketId = newSocketId;
  this.isActive = true;
  this.history.reconnectCount += 1;
  this.history.lastReconnect = new Date();
  this.history.disconnectedAt = null;
  return this.save();
};

// Static methods
sessionSchema.statics.findActiveSessions = function() {
  return this.find({
    isActive: true
  }).populate('userId', 'username displayName avatar');
};

sessionSchema.statics.findUserSessions = function(userId) {
  return this.find({
    userId,
    isActive: true
  });
};

sessionSchema.statics.findRoomSessions = function(roomId) {
  return this.find({
    'currentRoom.roomId': roomId,
    isActive: true
  }).populate('userId', 'username displayName avatar');
};

sessionSchema.statics.findTypingUsers = function(roomId) {
  return this.find({
    'typing.inRoom': roomId,
    'typing.isTyping': true,
    isActive: true
  }).populate('userId', 'username displayName avatar');
};

sessionSchema.statics.cleanupInactiveSessions = function() {
  const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
  
  return this.updateMany(
    {
      'status.lastActivity': { $lt: thirtyMinutesAgo },
      isActive: true
    },
    {
      isActive: false,
      'history.disconnectedAt': new Date()
    }
  );
};

sessionSchema.statics.getOnlineUsers = function() {
  return this.find({
    isActive: true
  })
  .populate('userId', 'username displayName avatar status')
  .select('userId currentRoom status.lastActivity');
};

sessionSchema.statics.getSessionStats = function() {
  return this.aggregate([
    {
      $match: {
        isActive: true
      }
    },
    {
      $group: {
        _id: null,
        totalSessions: { $sum: 1 },
        totalUsers: { $addToSet: '$userId' },
        avgSessionDuration: { $avg: '$history.totalOnlineTime' }
      }
    },
    {
      $project: {
        totalSessions: 1,
        uniqueUsers: { $size: '$totalUsers' },
        avgSessionDuration: 1
      }
    }
  ]);
};

// Pre-save middleware
sessionSchema.pre('save', function(next) {
  // Update total online time when disconnecting
  if (!this.isActive && this.history.disconnectedAt && !this.history.totalOnlineTime) {
    this.history.totalOnlineTime = this.sessionDuration;
  }
  
  next();
});

module.exports = mongoose.model('Session', sessionSchema); 