const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  // Basic Info
  messageId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // Sender Info
  sender: {
    userId: {
      type: String,
      required: true,
      ref: 'User'
    },
    username: {
      type: String,
      required: true
    },
    displayName: {
      type: String,
      required: true
    },
    avatar: {
      type: String,
      required: true
    }
  },
  
  // Message Content
  content: {
    type: String,
    required: true,
    maxlength: 5000
  },
  
  // Message Type
  type: {
    type: String,
    enum: ['text', 'image', 'video', 'audio', 'file', 'voice', 'gif', 'system'],
    default: 'text'
  },
  
  // Media Files
  media: {
    files: [{
      fileId: String,
      fileName: String,
      fileUrl: String,
      fileType: String,
      fileSize: Number,
      thumbnailUrl: String,
      duration: Number, // for video/audio
      dimensions: {
        width: Number,
        height: Number
      }
    }],
    gif: {
      url: String,
      provider: String, // giphy, tenor
      title: String
    }
  },
  
  // Message Context
  context: {
    roomId: {
      type: String,
      required: true,
      index: true
    },
    roomType: {
      type: String,
      enum: ['public', 'private', 'direct'],
      default: 'public'
    },
    isDirectMessage: {
      type: Boolean,
      default: false
    },
    recipientId: String, // for DMs
    threadId: String, // for replies
    replyTo: {
      messageId: String,
      senderName: String,
      content: String
    }
  },
  
  // Mentions & Tags
  mentions: [{
    userId: String,
    username: String,
    displayName: String,
    position: {
      start: Number,
      end: Number
    }
  }],
  
  // Reactions
  reactions: [{
    emoji: {
      type: String,
      required: true
    },
    users: [{
      userId: String,
      username: String,
      displayName: String,
      reactedAt: {
        type: Date,
        default: Date.now
      }
    }],
    count: {
      type: Number,
      default: 0
    }
  }],
  
  // Message Status
  status: {
    isEdited: {
      type: Boolean,
      default: false
    },
    editHistory: [{
      content: String,
      editedAt: Date,
      editedBy: String
    }],
    isDeleted: {
      type: Boolean,
      default: false
    },
    deletedAt: Date,
    deletedBy: String,
    isPinned: {
      type: Boolean,
      default: false
    },
    pinnedAt: Date,
    pinnedBy: String,
    isSelfDestruct: {
      type: Boolean,
      default: false
    },
    selfDestructAt: Date,
    selfDestructDuration: Number // in minutes
  },
  
  // Message Metadata
  metadata: {
    language: String,
    sentiment: String, // positive, negative, neutral
    hasLinks: Boolean,
    links: [{
      url: String,
      title: String,
      description: String,
      image: String
    }],
    wordCount: Number,
    characterCount: Number
  },
  
  // Delivery & Read Status
  delivery: {
    sentAt: {
      type: Date,
      default: Date.now
    },
    deliveredAt: Date,
    readBy: [{
      userId: String,
      username: String,
      readAt: Date
    }],
    deliveredTo: [{
      userId: String,
      deliveredAt: Date
    }]
  },
  
  // Moderation
  moderation: {
    isFlagged: {
      type: Boolean,
      default: false
    },
    flaggedBy: [{
      userId: String,
      reason: String,
      flaggedAt: Date
    }],
    isHidden: {
      type: Boolean,
      default: false
    },
    hiddenBy: String,
    hiddenAt: Date,
    hiddenReason: String
  },
  
  // Analytics
  analytics: {
    viewCount: {
      type: Number,
      default: 0
    },
    shareCount: {
      type: Number,
      default: 0
    },
    replyCount: {
      type: Number,
      default: 0
    },
    reactionCount: {
      type: Number,
      default: 0
    }
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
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
messageSchema.index({ 'context.roomId': 1, createdAt: -1 });
messageSchema.index({ 'sender.userId': 1, createdAt: -1 });
messageSchema.index({ 'context.threadId': 1 });
messageSchema.index({ 'mentions.userId': 1 });
messageSchema.index({ 'status.isPinned': 1, 'context.roomId': 1 });
messageSchema.index({ 'status.isSelfDestruct': 1, 'status.selfDestructAt': 1 });

// Virtual for formatted content
messageSchema.virtual('formattedContent').get(function() {
  if (this.type === 'text' || this.type === 'system') {
    return this.formatMentions(this.content);
  }
  return this.content;
});

// Virtual for reaction summary
messageSchema.virtual('reactionSummary').get(function() {
  return this.reactions.map(reaction => ({
    emoji: reaction.emoji,
    count: reaction.count,
    users: reaction.users.slice(0, 3).map(u => u.displayName) // Show first 3 users
  }));
});

// Virtual for is expired
messageSchema.virtual('isExpired').get(function() {
  if (!this.status.isSelfDestruct || !this.status.selfDestructAt) {
    return false;
  }
  return new Date() > this.status.selfDestructAt;
});

// Instance methods
messageSchema.methods.formatMentions = function(content) {
  let formattedContent = content;
  
  this.mentions.forEach(mention => {
    const mentionText = `@${mention.username}`;
    const replacement = `<span class="mention" data-user-id="${mention.userId}">${mentionText}</span>`;
    formattedContent = formattedContent.replace(mentionText, replacement);
  });
  
  return formattedContent;
};

messageSchema.methods.addReaction = function(userId, username, displayName, emoji) {
  let reaction = this.reactions.find(r => r.emoji === emoji);
  
  if (!reaction) {
    reaction = {
      emoji,
      users: [],
      count: 0
    };
    this.reactions.push(reaction);
  }
  
  // Check if user already reacted
  const existingReaction = reaction.users.find(u => u.userId === userId);
  if (!existingReaction) {
    reaction.users.push({
      userId,
      username,
      displayName,
      reactedAt: new Date()
    });
    reaction.count = reaction.users.length;
  }
  
  return this.save();
};

messageSchema.methods.removeReaction = function(userId, emoji) {
  const reaction = this.reactions.find(r => r.emoji === emoji);
  if (reaction) {
    reaction.users = reaction.users.filter(u => u.userId !== userId);
    reaction.count = reaction.users.length;
    
    if (reaction.count === 0) {
      this.reactions = this.reactions.filter(r => r.emoji !== emoji);
    }
  }
  
  return this.save();
};

messageSchema.methods.markAsRead = function(userId, username) {
  const existingRead = this.delivery.readBy.find(r => r.userId === userId);
  if (!existingRead) {
    this.delivery.readBy.push({
      userId,
      username,
      readAt: new Date()
    });
  }
  
  if (!this.delivery.deliveredAt) {
    this.delivery.deliveredAt = new Date();
  }
  
  return this.save();
};

messageSchema.methods.edit = function(newContent, editedBy) {
  this.status.editHistory.push({
    content: this.content,
    editedAt: new Date(),
    editedBy: editedBy
  });
  
  this.content = newContent;
  this.status.isEdited = true;
  this.updatedAt = new Date();
  
  return this.save();
};

messageSchema.methods.pin = function(pinnedBy) {
  this.status.isPinned = true;
  this.status.pinnedAt = new Date();
  this.status.pinnedBy = pinnedBy;
  
  return this.save();
};

messageSchema.methods.unpin = function() {
  this.status.isPinned = false;
  this.status.pinnedAt = null;
  this.status.pinnedBy = null;
  
  return this.save();
};

messageSchema.methods.setSelfDestruct = function(durationMinutes) {
  this.status.isSelfDestruct = true;
  this.status.selfDestructDuration = durationMinutes;
  this.status.selfDestructAt = new Date(Date.now() + durationMinutes * 60 * 1000);
  
  return this.save();
};

messageSchema.methods.flag = function(userId, reason) {
  this.moderation.isFlagged = true;
  this.moderation.flaggedBy.push({
    userId,
    reason,
    flaggedAt: new Date()
  });
  
  return this.save();
};

// Static methods
messageSchema.statics.findByRoom = function(roomId, limit = 50, offset = 0) {
  return this.find({
    'context.roomId': roomId,
    'status.isDeleted': false
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .skip(offset)
  .populate('sender.userId', 'username displayName avatar');
};

messageSchema.statics.findPinnedMessages = function(roomId) {
  return this.find({
    'context.roomId': roomId,
    'status.isPinned': true,
    'status.isDeleted': false
  })
  .sort({ 'status.pinnedAt': -1 })
  .populate('sender.userId', 'username displayName avatar');
};

messageSchema.statics.findThreadMessages = function(threadId) {
  return this.find({
    'context.threadId': threadId,
    'status.isDeleted': false
  })
  .sort({ createdAt: 1 })
  .populate('sender.userId', 'username displayName avatar');
};

messageSchema.statics.findDirectMessages = function(user1Id, user2Id, limit = 50) {
  return this.find({
    'context.isDirectMessage': true,
    'status.isDeleted': false,
    $or: [
      {
        'sender.userId': user1Id,
        'context.recipientId': user2Id
      },
      {
        'sender.userId': user2Id,
        'context.recipientId': user1Id
      }
    ]
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .populate('sender.userId', 'username displayName avatar');
};

messageSchema.statics.findMentions = function(userId, limit = 20) {
  return this.find({
    'mentions.userId': userId,
    'status.isDeleted': false
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .populate('sender.userId', 'username displayName avatar');
};

messageSchema.statics.cleanupExpiredMessages = function() {
  return this.updateMany(
    {
      'status.isSelfDestruct': true,
      'status.selfDestructAt': { $lt: new Date() }
    },
    {
      'status.isDeleted': true,
      'status.deletedAt': new Date(),
      'status.deletedBy': 'system'
    }
  );
};

// Pre-save middleware
messageSchema.pre('save', function(next) {
  // Update analytics
  this.analytics.reactionCount = this.reactions.reduce((total, reaction) => total + reaction.count, 0);
  
  // Update metadata
  if (this.content) {
    this.metadata.wordCount = this.content.split(/\s+/).length;
    this.metadata.characterCount = this.content.length;
    
    // Detect links
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const links = this.content.match(urlRegex);
    this.metadata.hasLinks = !!links;
    
    if (links) {
      this.metadata.links = links.map(url => ({ url }));
    }
  }
  
  next();
});

module.exports = mongoose.model('Message', messageSchema); 