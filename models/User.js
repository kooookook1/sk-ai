const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Basic Info
  userId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 20
  },
  displayName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    sparse: true
  },
  
  // Profile
  avatar: {
    type: String,
    default: function() {
      return `https://api.dicebear.com/7.x/avataaars/svg?seed=${this.userId}`;
    }
  },
  bio: {
    type: String,
    maxlength: 200,
    default: ''
  },
  status: {
    type: String,
    enum: ['online', 'away', 'busy', 'offline'],
    default: 'offline'
  },
  customStatus: {
    type: String,
    maxlength: 100,
    default: ''
  },
  
  // Activity
  lastSeen: {
    type: Date,
    default: Date.now
  },
  joinDate: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Preferences
  preferences: {
    theme: {
      type: String,
      enum: ['light', 'dark', 'auto'],
      default: 'dark'
    },
    language: {
      type: String,
      default: 'ar'
    },
    notifications: {
      enabled: { type: Boolean, default: true },
      sound: { type: Boolean, default: true },
      mentions: { type: Boolean, default: true },
      directMessages: { type: Boolean, default: true }
    },
    privacy: {
      showOnlineStatus: { type: Boolean, default: true },
      allowDirectMessages: { type: Boolean, default: true },
      showLastSeen: { type: Boolean, default: true }
    }
  },
  
  // Chat Settings
  chatSettings: {
    autoScroll: { type: Boolean, default: true },
    showTypingIndicator: { type: Boolean, default: true },
    messagePreview: { type: Boolean, default: true },
    emojiPicker: { type: Boolean, default: true }
  },
  
  // Statistics
  stats: {
    messagesSent: { type: Number, default: 0 },
    filesUploaded: { type: Number, default: 0 },
    voiceMessages: { type: Number, default: 0 },
    reactionsGiven: { type: Number, default: 0 },
    reactionsReceived: { type: Number, default: 0 },
    totalOnlineTime: { type: Number, default: 0 }, // in minutes
    lastActiveDate: { type: Date, default: Date.now }
  },
  
  // Relationships
  friends: [{
    userId: { type: String, ref: 'User' },
    status: { type: String, enum: ['pending', 'accepted', 'blocked'], default: 'pending' },
    addedAt: { type: Date, default: Date.now }
  }],
  
  blockedUsers: [{
    userId: { type: String, ref: 'User' },
    blockedAt: { type: Date, default: Date.now },
    reason: { type: String, maxlength: 200 }
  }],
  
  // Current Session
  currentSession: {
    socketId: String,
    roomId: String,
    isTyping: { type: Boolean, default: false },
    typingIn: String,
    lastTypingTime: Date
  },
  
  // Security
  password: {
    type: String,
    minlength: 6,
    select: false
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationToken: String,
  resetPasswordToken: String,
  resetPasswordExpires: Date,
  
  // Role & Permissions
  role: {
    type: String,
    enum: ['user', 'moderator', 'admin', 'superadmin'],
    default: 'user'
  },
  permissions: [{
    type: String,
    enum: [
      'send_messages',
      'upload_files',
      'send_voice',
      'pin_messages',
      'delete_messages',
      'ban_users',
      'manage_rooms',
      'view_analytics'
    ]
  }],
  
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
userSchema.index({ username: 1 });
userSchema.index({ email: 1 });
userSchema.index({ status: 1, lastSeen: -1 });
userSchema.index({ 'currentSession.roomId': 1 });

// Virtual for online status
userSchema.virtual('isOnline').get(function() {
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  return this.lastSeen > fiveMinutesAgo && this.status !== 'offline';
});

// Virtual for display name
userSchema.virtual('displayNameOrUsername').get(function() {
  return this.displayName || this.username;
});

// Pre-save middleware
userSchema.pre('save', async function(next) {
  // Hash password if modified
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  
  // Update lastSeen if status changed to online
  if (this.isModified('status') && this.status === 'online') {
    this.lastSeen = new Date();
  }
  
  next();
});

// Instance methods
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.updateLastSeen = function() {
  this.lastSeen = new Date();
  this.stats.lastActiveDate = new Date();
  return this.save();
};

userSchema.methods.addFriend = function(friendUserId) {
  const existingFriend = this.friends.find(f => f.userId === friendUserId);
  if (!existingFriend) {
    this.friends.push({ userId: friendUserId });
  }
  return this.save();
};

userSchema.methods.blockUser = function(userId, reason = '') {
  const existingBlock = this.blockedUsers.find(b => b.userId === userId);
  if (!existingBlock) {
    this.blockedUsers.push({ userId, reason });
  }
  return this.save();
};

userSchema.methods.unblockUser = function(userId) {
  this.blockedUsers = this.blockedUsers.filter(b => b.userId !== userId);
  return this.save();
};

userSchema.methods.isBlocked = function(userId) {
  return this.blockedUsers.some(b => b.userId === userId);
};

userSchema.methods.canReceiveMessageFrom = function(senderId) {
  return !this.isBlocked(senderId) && this.preferences.privacy.allowDirectMessages;
};

// Static methods
userSchema.statics.findOnlineUsers = function() {
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  return this.find({
    lastSeen: { $gt: fiveMinutesAgo },
    status: { $ne: 'offline' }
  }).select('userId username displayName avatar status customStatus');
};

userSchema.statics.findByUsernameOrEmail = function(identifier) {
  return this.findOne({
    $or: [
      { username: identifier },
      { email: identifier }
    ]
  });
};

userSchema.statics.createGuestUser = function() {
  const guestId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  return this.create({
    userId: guestId,
    username: `guest_${Math.random().toString(36).substr(2, 6)}`,
    displayName: `مستخدم ${Math.floor(Math.random() * 1000)}`,
    role: 'user',
    isVerified: false
  });
};

module.exports = mongoose.model('User', userSchema); 