const mongoose = require('mongoose');
const path = require('path');

const fileSchema = new mongoose.Schema({
  // Basic Info
  fileId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // File Details
  originalName: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  fileUrl: {
    type: String,
    required: true
  },
  
  // File Properties
  mimeType: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  fileExtension: {
    type: String,
    required: true
  },
  
  // File Type Classification
  fileType: {
    type: String,
    enum: ['image', 'video', 'audio', 'document', 'archive', 'other'],
    required: true
  },
  
  // Media Properties (for images/videos)
  media: {
    width: Number,
    height: Number,
    duration: Number, // for video/audio
    bitrate: Number,
    fps: Number, // for video
    channels: Number, // for audio
    sampleRate: Number, // for audio
    thumbnailUrl: String,
    previewUrl: String
  },
  
  // Upload Info
  uploadedBy: {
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
    }
  },
  
  // Usage Context
  context: {
    roomId: String,
    messageId: String,
    isPublic: {
      type: Boolean,
      default: true
    },
    isTemporary: {
      type: Boolean,
      default: false
    },
    expiresAt: Date
  },
  
  // File Processing
  processing: {
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending'
    },
    progress: {
      type: Number,
      default: 0
    },
    error: String,
    processedAt: Date
  },
  
  // File Security
  security: {
    isScanned: {
      type: Boolean,
      default: false
    },
    scanResult: {
      type: String,
      enum: ['clean', 'suspicious', 'malicious'],
      default: 'clean'
    },
    scanDetails: String,
    scannedAt: Date,
    isEncrypted: {
      type: Boolean,
      default: false
    },
    encryptionKey: String
  },
  
  // File Analytics
  analytics: {
    downloadCount: {
      type: Number,
      default: 0
    },
    viewCount: {
      type: Number,
      default: 0
    },
    shareCount: {
      type: Number,
      default: 0
    },
    lastAccessed: Date
  },
  
  // File Metadata
  metadata: {
    title: String,
    description: String,
    tags: [String],
    language: String,
    category: String,
    customFields: mongoose.Schema.Types.Mixed
  },
  
  // File Permissions
  permissions: {
    isPublic: {
      type: Boolean,
      default: true
    },
    allowedUsers: [String],
    blockedUsers: [String],
    requireAuth: {
      type: Boolean,
      default: false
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
fileSchema.index({ 'uploadedBy.userId': 1, createdAt: -1 });
fileSchema.index({ fileType: 1, createdAt: -1 });
fileSchema.index({ 'context.roomId': 1 });
fileSchema.index({ 'processing.status': 1 });
fileSchema.index({ 'security.isScanned': 1 });
fileSchema.index({ 'context.expiresAt': 1 });

// Virtual for file size in human readable format
fileSchema.virtual('fileSizeFormatted').get(function() {
  const bytes = this.fileSize;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  if (bytes === 0) return '0 Bytes';
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
});

// Virtual for file icon
fileSchema.virtual('fileIcon').get(function() {
  const iconMap = {
    image: 'fas fa-image',
    video: 'fas fa-video',
    audio: 'fas fa-music',
    document: 'fas fa-file-alt',
    archive: 'fas fa-file-archive',
    other: 'fas fa-file'
  };
  return iconMap[this.fileType] || 'fas fa-file';
});

// Virtual for is expired
fileSchema.virtual('isExpired').get(function() {
  if (!this.context.expiresAt) return false;
  return new Date() > this.context.expiresAt;
});

// Virtual for can be accessed
fileSchema.virtual('canBeAccessed').get(function() {
  if (this.isExpired) return false;
  if (this.processing.status !== 'completed') return false;
  if (this.security.scanResult === 'malicious') return false;
  return true;
});

// Instance methods
fileSchema.methods.updateDownloadCount = function() {
  this.analytics.downloadCount += 1;
  this.analytics.lastAccessed = new Date();
  return this.save();
};

fileSchema.methods.updateViewCount = function() {
  this.analytics.viewCount += 1;
  this.analytics.lastAccessed = new Date();
  return this.save();
};

fileSchema.methods.updateShareCount = function() {
  this.analytics.shareCount += 1;
  return this.save();
};

fileSchema.methods.setProcessingStatus = function(status, progress = 0, error = null) {
  this.processing.status = status;
  this.processing.progress = progress;
  
  if (error) {
    this.processing.error = error;
  }
  
  if (status === 'completed') {
    this.processing.processedAt = new Date();
  }
  
  return this.save();
};

fileSchema.methods.setScanResult = function(result, details = '') {
  this.security.isScanned = true;
  this.security.scanResult = result;
  this.security.scanDetails = details;
  this.security.scannedAt = new Date();
  return this.save();
};

fileSchema.methods.setExpiration = function(days) {
  if (days) {
    this.context.expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    this.context.isTemporary = true;
  } else {
    this.context.expiresAt = null;
    this.context.isTemporary = false;
  }
  return this.save();
};

fileSchema.methods.canUserAccess = function(userId) {
  // Check if file is public
  if (this.permissions.isPublic) return true;
  
  // Check if user is uploader
  if (this.uploadedBy.userId === userId) return true;
  
  // Check allowed users
  if (this.permissions.allowedUsers.includes(userId)) return true;
  
  // Check blocked users
  if (this.permissions.blockedUsers.includes(userId)) return false;
  
  return false;
};

// Static methods
fileSchema.statics.findByUser = function(userId, limit = 50, offset = 0) {
  return this.find({
    'uploadedBy.userId': userId
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .skip(offset);
};

fileSchema.statics.findByRoom = function(roomId, limit = 50, offset = 0) {
  return this.find({
    'context.roomId': roomId,
    'processing.status': 'completed'
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .skip(offset);
};

fileSchema.statics.findByType = function(fileType, limit = 50, offset = 0) {
  return this.find({
    fileType,
    'processing.status': 'completed',
    'permissions.isPublic': true
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .skip(offset);
};

fileSchema.statics.findExpiredFiles = function() {
  return this.find({
    'context.expiresAt': { $lt: new Date() }
  });
};

fileSchema.statics.findUnscannedFiles = function() {
  return this.find({
    'security.isScanned': false,
    'processing.status': 'completed'
  });
};

fileSchema.statics.findLargeFiles = function(sizeLimit = 100 * 1024 * 1024) { // 100MB
  return this.find({
    fileSize: { $gt: sizeLimit }
  });
};

fileSchema.statics.cleanupExpiredFiles = function() {
  return this.deleteMany({
    'context.expiresAt': { $lt: new Date() }
  });
};

fileSchema.statics.getStorageStats = function() {
  return this.aggregate([
    {
      $group: {
        _id: '$fileType',
        count: { $sum: 1 },
        totalSize: { $sum: '$fileSize' },
        avgSize: { $avg: '$fileSize' }
      }
    }
  ]);
};

// Pre-save middleware
fileSchema.pre('save', function(next) {
  // Set file extension
  if (!this.fileExtension) {
    this.fileExtension = path.extname(this.originalName).toLowerCase();
  }
  
  // Set file type based on mime type
  if (!this.fileType) {
    if (this.mimeType.startsWith('image/')) {
      this.fileType = 'image';
    } else if (this.mimeType.startsWith('video/')) {
      this.fileType = 'video';
    } else if (this.mimeType.startsWith('audio/')) {
      this.fileType = 'audio';
    } else if (this.mimeType.includes('pdf') || this.mimeType.includes('document')) {
      this.fileType = 'document';
    } else if (this.mimeType.includes('zip') || this.mimeType.includes('rar')) {
      this.fileType = 'archive';
    } else {
      this.fileType = 'other';
    }
  }
  
  next();
});

module.exports = mongoose.model('File', fileSchema); 