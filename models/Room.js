const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  // Basic Info
  roomId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    maxlength: 500,
    default: ''
  },
  
  // Room Type & Settings
  type: {
    type: String,
    enum: ['public', 'private', 'direct', 'system'],
    default: 'public'
  },
  
  category: {
    type: String,
    enum: ['general', 'technical', 'support', 'casual', 'gaming', 'news', 'help'],
    default: 'general'
  },
  
  // Room Configuration
  settings: {
    isActive: {
      type: Boolean,
      default: true
    },
    isArchived: {
      type: Boolean,
      default: false
    },
    allowGuests: {
      type: Boolean,
      default: true
    },
    requireApproval: {
      type: Boolean,
      default: false
    },
    maxUsers: {
      type: Number,
      default: 1000
    },
    slowMode: {
      enabled: {
        type: Boolean,
        default: false
      },
      interval: {
        type: Number,
        default: 5 // seconds
      }
    },
    autoDelete: {
      enabled: {
        type: Boolean,
        default: false
      },
      days: {
        type: Number,
        default: 30
      }
    }
  },
  
  // Room Appearance
  appearance: {
    icon: {
      type: String,
      default: 'fas fa-comments'
    },
    color: {
      type: String,
      default: '#3b82f6'
    },
    background: {
      type: String,
      default: ''
    },
    customCSS: {
      type: String,
      default: ''
    }
  },
  
  // Room Members & Permissions
  members: [{
    userId: {
      type: String,
      required: true,
      ref: 'User'
    },
    role: {
      type: String,
      enum: ['member', 'moderator', 'admin', 'owner'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    lastActivity: {
      type: Date,
      default: Date.now
    },
    isMuted: {
      type: Boolean,
      default: false
    },
    muteExpiresAt: Date,
    permissions: [{
      type: String,
      enum: [
        'send_messages',
        'upload_files',
        'send_voice',
        'pin_messages',
        'delete_messages',
        'ban_users',
        'manage_room',
        'view_analytics'
      ]
    }]
  }],
  
  // Banned Users
  bannedUsers: [{
    userId: {
      type: String,
      required: true,
      ref: 'User'
    },
    bannedBy: {
      type: String,
      required: true
    },
    bannedAt: {
      type: Date,
      default: Date.now
    },
    reason: {
      type: String,
      maxlength: 200
    },
    expiresAt: Date // null for permanent ban
  }],
  
  // Room Statistics
  stats: {
    totalMessages: {
      type: Number,
      default: 0
    },
    totalUsers: {
      type: Number,
      default: 0
    },
    activeUsers: {
      type: Number,
      default: 0
    },
    peakUsers: {
      type: Number,
      default: 0
    },
    peakUsersAt: Date,
    createdAt: {
      type: Date,
      default: Date.now
    },
    lastActivity: {
      type: Date,
      default: Date.now
    }
  },
  
  // Pinned Messages
  pinnedMessages: [{
    messageId: {
      type: String,
      required: true,
      ref: 'Message'
    },
    pinnedBy: {
      type: String,
      required: true
    },
    pinnedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Room Rules & Guidelines
  rules: [{
    title: {
      type: String,
      required: true,
      maxlength: 100
    },
    description: {
      type: String,
      required: true,
      maxlength: 500
    },
    order: {
      type: Number,
      default: 0
    }
  }],
  
  // Room Tags
  tags: [{
    type: String,
    trim: true,
    maxlength: 20
  }],
  
  // Room Metadata
  metadata: {
    language: {
      type: String,
      default: 'ar'
    },
    region: {
      type: String,
      default: 'global'
    },
    ageGroup: {
      type: String,
      enum: ['all', '13+', '16+', '18+'],
      default: 'all'
    },
    topics: [{
      type: String,
      maxlength: 50
    }]
  },
  
  // Room Moderation
  moderation: {
    autoModeration: {
      enabled: {
        type: Boolean,
        default: false
      },
      filters: [{
        type: String,
        enum: ['spam', 'profanity', 'links', 'caps']
      }]
    },
    wordFilter: [{
      word: {
        type: String,
        required: true
      },
      action: {
        type: String,
        enum: ['block', 'replace', 'warn'],
        default: 'block'
      },
      replacement: String
    }],
    linkWhitelist: [{
      type: String
    }],
    linkBlacklist: [{
      type: String
    }]
  },
  
  // Room Integrations
  integrations: {
    webhooks: [{
      url: String,
      events: [{
        type: String,
        enum: ['message', 'user_join', 'user_leave', 'reaction']
      }],
      isActive: {
        type: Boolean,
        default: true
      }
    }],
    bots: [{
      botId: String,
      name: String,
      isActive: {
        type: Boolean,
        default: true
      },
      permissions: [{
        type: String
      }]
    }]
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
roomSchema.index({ type: 1, category: 1 });
roomSchema.index({ 'settings.isActive': 1, 'settings.isArchived': 1 });
roomSchema.index({ 'stats.lastActivity': -1 });
roomSchema.index({ tags: 1 });

// Virtual for member count
roomSchema.virtual('memberCount').get(function() {
  return this.members.length;
});

// Virtual for online member count
roomSchema.virtual('onlineMemberCount').get(function() {
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  return this.members.filter(member => member.lastActivity > fiveMinutesAgo).length;
});

// Virtual for room status
roomSchema.virtual('status').get(function() {
  if (this.settings.isArchived) return 'archived';
  if (!this.settings.isActive) return 'inactive';
  return 'active';
});

// Instance methods
roomSchema.methods.addMember = function(userId, role = 'member') {
  const existingMember = this.members.find(m => m.userId === userId);
  if (!existingMember) {
    this.members.push({
      userId,
      role,
      joinedAt: new Date(),
      lastActivity: new Date()
    });
    this.stats.totalUsers = this.members.length;
  }
  return this.save();
};

roomSchema.methods.removeMember = function(userId) {
  this.members = this.members.filter(m => m.userId !== userId);
  this.stats.totalUsers = this.members.length;
  return this.save();
};

roomSchema.methods.updateMemberActivity = function(userId) {
  const member = this.members.find(m => m.userId === userId);
  if (member) {
    member.lastActivity = new Date();
    this.stats.lastActivity = new Date();
    
    // Update peak users
    const onlineCount = this.onlineMemberCount;
    if (onlineCount > this.stats.peakUsers) {
      this.stats.peakUsers = onlineCount;
      this.stats.peakUsersAt = new Date();
    }
  }
  return this.save();
};

roomSchema.methods.banUser = function(userId, bannedBy, reason = '', expiresAt = null) {
  const existingBan = this.bannedUsers.find(b => b.userId === userId);
  if (!existingBan) {
    this.bannedUsers.push({
      userId,
      bannedBy,
      reason,
      bannedAt: new Date(),
      expiresAt
    });
  }
  return this.save();
};

roomSchema.methods.unbanUser = function(userId) {
  this.bannedUsers = this.bannedUsers.filter(b => b.userId !== userId);
  return this.save();
};

roomSchema.methods.isUserBanned = function(userId) {
  const ban = this.bannedUsers.find(b => b.userId === userId);
  if (!ban) return false;
  
  // Check if ban has expired
  if (ban.expiresAt && ban.expiresAt < new Date()) {
    this.unbanUser(userId);
    return false;
  }
  
  return true;
};

roomSchema.methods.pinMessage = function(messageId, pinnedBy) {
  const existingPin = this.pinnedMessages.find(p => p.messageId === messageId);
  if (!existingPin) {
    this.pinnedMessages.push({
      messageId,
      pinnedBy,
      pinnedAt: new Date()
    });
  }
  return this.save();
};

roomSchema.methods.unpinMessage = function(messageId) {
  this.pinnedMessages = this.pinnedMessages.filter(p => p.messageId !== messageId);
  return this.save();
};

roomSchema.methods.getMemberRole = function(userId) {
  const member = this.members.find(m => m.userId === userId);
  return member ? member.role : null;
};

roomSchema.methods.hasPermission = function(userId, permission) {
  const member = this.members.find(m => m.userId === userId);
  if (!member) return false;
  
  // Owner has all permissions
  if (member.role === 'owner') return true;
  
  // Check specific permissions
  return member.permissions.includes(permission);
};

roomSchema.methods.isUserMuted = function(userId) {
  const member = this.members.find(m => m.userId === userId);
  if (!member) return false;
  
  if (!member.isMuted) return false;
  
  // Check if mute has expired
  if (member.muteExpiresAt && member.muteExpiresAt < new Date()) {
    member.isMuted = false;
    member.muteExpiresAt = null;
    this.save();
    return false;
  }
  
  return true;
};

// Static methods
roomSchema.statics.findPublicRooms = function() {
  return this.find({
    type: 'public',
    'settings.isActive': true,
    'settings.isArchived': false
  }).sort({ 'stats.lastActivity': -1 });
};

roomSchema.statics.findByCategory = function(category) {
  return this.find({
    category,
    'settings.isActive': true,
    'settings.isArchived': false
  }).sort({ 'stats.lastActivity': -1 });
};

roomSchema.statics.findByTag = function(tag) {
  return this.find({
    tags: tag,
    'settings.isActive': true,
    'settings.isArchived': false
  }).sort({ 'stats.lastActivity': -1 });
};

roomSchema.statics.findUserRooms = function(userId) {
  return this.find({
    'members.userId': userId,
    'settings.isActive': true,
    'settings.isArchived': false
  }).sort({ 'stats.lastActivity': -1 });
};

roomSchema.statics.findDirectRoom = function(user1Id, user2Id) {
  return this.findOne({
    type: 'direct',
    'members.userId': { $all: [user1Id, user2Id] },
    'members': { $size: 2 }
  });
};

roomSchema.statics.createDirectRoom = function(user1Id, user2Id) {
  const roomId = `dm_${[user1Id, user2Id].sort().join('_')}`;
  
  return this.create({
    roomId,
    name: 'رسالة خاصة',
    type: 'direct',
    category: 'direct',
    members: [
      { userId: user1Id, role: 'member' },
      { userId: user2Id, role: 'member' }
    ],
    settings: {
      allowGuests: false,
      maxUsers: 2
    }
  });
};

roomSchema.statics.cleanupExpiredBans = function() {
  return this.updateMany(
    {
      'bannedUsers.expiresAt': { $lt: new Date() }
    },
    {
      $pull: {
        bannedUsers: {
          expiresAt: { $lt: new Date() }
        }
      }
    }
  );
};

// Pre-save middleware
roomSchema.pre('save', function(next) {
  // Update member counts
  this.stats.totalUsers = this.members.length;
  this.stats.activeUsers = this.onlineMemberCount;
  
  // Update last activity
  this.stats.lastActivity = new Date();
  
  next();
});

module.exports = mongoose.model('Room', roomSchema); 