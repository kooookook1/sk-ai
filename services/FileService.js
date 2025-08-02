const sharp = require('sharp');
const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs').promises;
const { v4: uuidv4 } = require('uuid');
const File = require('../models/File');
const EventService = require('./EventService');

class FileService {
    constructor() {
        this.uploadDir = 'uploads';
        this.thumbnailsDir = 'uploads/thumbnails';
        this.previewsDir = 'uploads/previews';
        this.tempDir = 'uploads/temp';
        
        this.ensureDirectories();
        this.setupFFmpeg();
    }

    async ensureDirectories() {
        const dirs = [this.uploadDir, this.thumbnailsDir, this.previewsDir, this.tempDir];
        
        for (const dir of dirs) {
            try {
                await fs.access(dir);
            } catch {
                await fs.mkdir(dir, { recursive: true });
            }
        }
    }

    setupFFmpeg() {
        // Set FFmpeg path for static binary
        const ffmpegPath = require('ffmpeg-static');
        ffmpeg.setFfmpegPath(ffmpegPath);
    }

    // Main file upload method
    async uploadFile(file, userData, roomId = null, options = {}) {
        try {
            const fileId = uuidv4();
            const fileExtension = path.extname(file.originalname).toLowerCase();
            const fileName = `${fileId}${fileExtension}`;
            const filePath = path.join(this.uploadDir, fileName);
            
            // Save original file
            await fs.writeFile(filePath, file.buffer);
            
            // Create file record
            const fileData = {
                fileId,
                originalName: file.originalname,
                fileName,
                filePath,
                fileUrl: `/uploads/${fileName}`,
                mimeType: file.mimetype,
                fileSize: file.size,
                fileExtension,
                uploadedBy: {
                    userId: userData.userId,
                    username: userData.username,
                    displayName: userData.displayName
                },
                context: {
                    roomId,
                    isPublic: options.isPublic !== false,
                    isTemporary: options.isTemporary || false,
                    expiresAt: options.expiresAt || null
                }
            };

            const fileRecord = new File(fileData);
            await fileRecord.save();

            // Process file based on type
            await this.processFile(fileRecord);

            // Publish event
            await EventService.fileUploaded(fileRecord, userData);

            return fileRecord;
        } catch (error) {
            console.error('File upload error:', error);
            throw error;
        }
    }

    // Process uploaded file
    async processFile(fileRecord) {
        try {
            fileRecord.setProcessingStatus('processing', 10);
            
            const fileType = this.getFileType(fileRecord.mimeType);
            fileRecord.fileType = fileType;
            
            switch (fileType) {
                case 'image':
                    await this.processImage(fileRecord);
                    break;
                case 'video':
                    await this.processVideo(fileRecord);
                    break;
                case 'audio':
                    await this.processAudio(fileRecord);
                    break;
                default:
                    // No processing needed for other file types
                    break;
            }
            
            fileRecord.setProcessingStatus('completed', 100);
            await fileRecord.save();
            
            // Publish event
            await EventService.fileProcessed(fileRecord);
            
        } catch (error) {
            console.error('File processing error:', error);
            fileRecord.setProcessingStatus('failed', 0, error.message);
            await fileRecord.save();
            throw error;
        }
    }

    // Process image files
    async processImage(fileRecord) {
        const imagePath = fileRecord.filePath;
        const thumbnailPath = path.join(this.thumbnailsDir, `thumb_${fileRecord.fileName}`);
        const previewPath = path.join(this.previewsDir, `preview_${fileRecord.fileName}`);
        
        try {
            const image = sharp(imagePath);
            const metadata = await image.metadata();
            
            // Update media info
            fileRecord.media = {
                width: metadata.width,
                height: metadata.height,
                thumbnailUrl: `/uploads/thumbnails/thumb_${fileRecord.fileName}`,
                previewUrl: `/uploads/previews/preview_${fileRecord.fileName}`
            };
            
            // Generate thumbnail (150x150)
            await image
                .resize(150, 150, { fit: 'cover' })
                .jpeg({ quality: 80 })
                .toFile(thumbnailPath);
            
            // Generate preview (800x600 max)
            await sharp(imagePath)
                .resize(800, 600, { fit: 'inside', withoutEnlargement: true })
                .jpeg({ quality: 85 })
                .toFile(previewPath);
            
        } catch (error) {
            console.error('Image processing error:', error);
            throw error;
        }
    }

    // Process video files
    async processVideo(fileRecord) {
        const videoPath = fileRecord.filePath;
        const thumbnailPath = path.join(this.thumbnailsDir, `thumb_${fileRecord.fileId}.jpg`);
        const previewPath = path.join(this.previewsDir, `preview_${fileRecord.fileId}.mp4`);
        
        try {
            // Get video metadata
            const metadata = await this.getVideoMetadata(videoPath);
            
            // Update media info
            fileRecord.media = {
                width: metadata.width,
                height: metadata.height,
                duration: metadata.duration,
                bitrate: metadata.bitrate,
                fps: metadata.fps,
                thumbnailUrl: `/uploads/thumbnails/thumb_${fileRecord.fileId}.jpg`,
                previewUrl: `/uploads/previews/preview_${fileRecord.fileId}.mp4`
            };
            
            // Generate thumbnail
            await this.generateVideoThumbnail(videoPath, thumbnailPath);
            
            // Generate preview (lower quality, shorter duration)
            await this.generateVideoPreview(videoPath, previewPath);
            
        } catch (error) {
            console.error('Video processing error:', error);
            throw error;
        }
    }

    // Process audio files
    async processAudio(fileRecord) {
        const audioPath = fileRecord.filePath;
        
        try {
            // Get audio metadata
            const metadata = await this.getAudioMetadata(audioPath);
            
            // Update media info
            fileRecord.media = {
                duration: metadata.duration,
                bitrate: metadata.bitrate,
                channels: metadata.channels,
                sampleRate: metadata.sampleRate
            };
            
        } catch (error) {
            console.error('Audio processing error:', error);
            throw error;
        }
    }

    // Get video metadata
    getVideoMetadata(videoPath) {
        return new Promise((resolve, reject) => {
            ffmpeg.ffprobe(videoPath, (err, metadata) => {
                if (err) {
                    reject(err);
                    return;
                }
                
                const videoStream = metadata.streams.find(s => s.codec_type === 'video');
                const audioStream = metadata.streams.find(s => s.codec_type === 'audio');
                
                resolve({
                    width: videoStream?.width || 0,
                    height: videoStream?.height || 0,
                    duration: metadata.format.duration || 0,
                    bitrate: metadata.format.bit_rate || 0,
                    fps: videoStream?.r_frame_rate ? eval(videoStream.r_frame_rate) : 0,
                    channels: audioStream?.channels || 0,
                    sampleRate: audioStream?.sample_rate || 0
                });
            });
        });
    }

    // Get audio metadata
    getAudioMetadata(audioPath) {
        return new Promise((resolve, reject) => {
            ffmpeg.ffprobe(audioPath, (err, metadata) => {
                if (err) {
                    reject(err);
                    return;
                }
                
                const audioStream = metadata.streams.find(s => s.codec_type === 'audio');
                
                resolve({
                    duration: metadata.format.duration || 0,
                    bitrate: metadata.format.bit_rate || 0,
                    channels: audioStream?.channels || 0,
                    sampleRate: audioStream?.sample_rate || 0
                });
            });
        });
    }

    // Generate video thumbnail
    generateVideoThumbnail(videoPath, thumbnailPath) {
        return new Promise((resolve, reject) => {
            ffmpeg(videoPath)
                .screenshots({
                    timestamps: ['50%'],
                    filename: path.basename(thumbnailPath),
                    folder: path.dirname(thumbnailPath),
                    size: '320x240'
                })
                .on('end', resolve)
                .on('error', reject);
        });
    }

    // Generate video preview
    generateVideoPreview(videoPath, previewPath) {
        return new Promise((resolve, reject) => {
            ffmpeg(videoPath)
                .outputOptions([
                    '-c:v libx264',
                    '-c:a aac',
                    '-b:v 500k',
                    '-b:a 128k',
                    '-vf scale=640:480',
                    '-t 30' // Limit to 30 seconds
                ])
                .output(previewPath)
                .on('end', resolve)
                .on('error', reject)
                .run();
        });
    }

    // Get file type from MIME type
    getFileType(mimeType) {
        if (mimeType.startsWith('image/')) return 'image';
        if (mimeType.startsWith('video/')) return 'video';
        if (mimeType.startsWith('audio/')) return 'audio';
        if (mimeType.includes('pdf') || mimeType.includes('document')) return 'document';
        if (mimeType.includes('zip') || mimeType.includes('rar')) return 'archive';
        return 'other';
    }

    // Check if file type is allowed
    isFileTypeAllowed(mimeType) {
        const allowedTypes = [
            // Images
            'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
            // Videos
            'video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/flv', 'video/webm',
            // Audio
            'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp3', 'audio/aac',
            // Documents
            'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'text/plain', 'text/csv',
            // Archives
            'application/zip', 'application/x-rar-compressed', 'application/x-7z-compressed'
        ];
        
        return allowedTypes.includes(mimeType);
    }

    // Check file size limit
    isFileSizeAllowed(fileSize, userRole = 'user') {
        const limits = {
            user: 50 * 1024 * 1024, // 50MB
            moderator: 100 * 1024 * 1024, // 100MB
            admin: 500 * 1024 * 1024 // 500MB
        };
        
        return fileSize <= limits[userRole];
    }

    // Delete file
    async deleteFile(fileId, userData) {
        try {
            const fileRecord = await File.findOne({ fileId });
            if (!fileRecord) {
                throw new Error('File not found');
            }
            
            // Check permissions
            if (fileRecord.uploadedBy.userId !== userData.userId && userData.role !== 'admin') {
                throw new Error('Permission denied');
            }
            
            // Delete physical files
            await this.deletePhysicalFiles(fileRecord);
            
            // Delete from database
            await fileRecord.remove();
            
            // Publish event
            await EventService.fileDeleted(fileRecord, userData.userId);
            
            return true;
        } catch (error) {
            console.error('File deletion error:', error);
            throw error;
        }
    }

    // Delete physical files
    async deletePhysicalFiles(fileRecord) {
        const filesToDelete = [fileRecord.filePath];
        
        // Add thumbnail and preview if they exist
        if (fileRecord.media?.thumbnailUrl) {
            const thumbnailPath = path.join(process.cwd(), fileRecord.media.thumbnailUrl.substring(1));
            filesToDelete.push(thumbnailPath);
        }
        
        if (fileRecord.media?.previewUrl) {
            const previewPath = path.join(process.cwd(), fileRecord.media.previewUrl.substring(1));
            filesToDelete.push(previewPath);
        }
        
        for (const filePath of filesToDelete) {
            try {
                await fs.unlink(filePath);
            } catch (error) {
                console.warn(`Could not delete file: ${filePath}`, error.message);
            }
        }
    }

    // Get file by ID
    async getFile(fileId) {
        return await File.findOne({ fileId });
    }

    // Get files by room
    async getRoomFiles(roomId, limit = 50, offset = 0) {
        return await File.findByRoom(roomId, limit, offset);
    }

    // Get user files
    async getUserFiles(userId, limit = 50, offset = 0) {
        return await File.findByUser(userId, limit, offset);
    }

    // Search files
    async searchFiles(query, options = {}) {
        const searchQuery = {
            $or: [
                { originalName: { $regex: query, $options: 'i' } },
                { 'metadata.title': { $regex: query, $options: 'i' } },
                { 'metadata.description': { $regex: query, $options: 'i' } },
                { 'metadata.tags': { $in: [new RegExp(query, 'i')] } }
            ]
        };
        
        if (options.fileType) {
            searchQuery.fileType = options.fileType;
        }
        
        if (options.userId) {
            searchQuery['uploadedBy.userId'] = options.userId;
        }
        
        return await File.find(searchQuery)
            .sort({ createdAt: -1 })
            .limit(options.limit || 50)
            .skip(options.offset || 0);
    }

    // Cleanup expired files
    async cleanupExpiredFiles() {
        try {
            const expiredFiles = await File.findExpiredFiles();
            
            for (const file of expiredFiles) {
                await this.deletePhysicalFiles(file);
                await file.remove();
            }
            
            console.log(`Cleaned up ${expiredFiles.length} expired files`);
            return expiredFiles.length;
        } catch (error) {
            console.error('Cleanup error:', error);
            throw error;
        }
    }

    // Get storage statistics
    async getStorageStats() {
        try {
            const stats = await File.getStorageStats();
            const totalFiles = await File.countDocuments();
            const totalSize = await File.aggregate([
                { $group: { _id: null, totalSize: { $sum: '$fileSize' } } }
            ]);
            
            return {
                totalFiles,
                totalSize: totalSize[0]?.totalSize || 0,
                byType: stats,
                averageFileSize: totalFiles > 0 ? (totalSize[0]?.totalSize || 0) / totalFiles : 0
            };
        } catch (error) {
            console.error('Storage stats error:', error);
            throw error;
        }
    }

    // Generate file URL
    generateFileUrl(fileName) {
        return `/uploads/${fileName}`;
    }

    // Validate file upload
    validateFileUpload(file, userData) {
        const errors = [];
        
        if (!file) {
            errors.push('No file provided');
            return errors;
        }
        
        if (!this.isFileTypeAllowed(file.mimetype)) {
            errors.push('File type not allowed');
        }
        
        if (!this.isFileSizeAllowed(file.size, userData.role)) {
            errors.push('File size exceeds limit');
        }
        
        return errors;
    }
}

module.exports = new FileService(); 