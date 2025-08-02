const EventEmitter = require('events');
const Redis = require('ioredis');

class EventService extends EventEmitter {
    constructor() {
        super();
        this.redis = new Redis({
            host: process.env.REDIS_HOST || 'localhost',
            port: process.env.REDIS_PORT || 6379,
            password: process.env.REDIS_PASSWORD,
            retryDelayOnFailover: 100,
            maxRetriesPerRequest: 3
        });
        
        this.setupRedisListeners();
        this.setupEventHandlers();
    }

    setupRedisListeners() {
        // Listen for events from other instances
        this.redis.subscribe('chat:events', (err) => {
            if (err) {
                console.error('Redis subscription error:', err);
            }
        });

        this.redis.on('message', (channel, message) => {
            if (channel === 'chat:events') {
                try {
                    const event = JSON.parse(message);
                    this.emit(event.type, event.data);
                } catch (error) {
                    console.error('Error parsing event:', error);
                }
            }
        });
    }

    setupEventHandlers() {
        // User events
        this.on('user:connected', this.handleUserConnected.bind(this));
        this.on('user:disconnected', this.handleUserDisconnected.bind(this));
        this.on('user:status_changed', this.handleUserStatusChanged.bind(this));
        this.on('user:typing', this.handleUserTyping.bind(this));
        this.on('user:stopped_typing', this.handleUserStoppedTyping.bind(this));

        // Message events
        this.on('message:sent', this.handleMessageSent.bind(this));
        this.on('message:edited', this.handleMessageEdited.bind(this));
        this.on('message:deleted', this.handleMessageDeleted.bind(this));
        this.on('message:pinned', this.handleMessagePinned.bind(this));
        this.on('message:reaction_added', this.handleMessageReactionAdded.bind(this));
        this.on('message:reaction_removed', this.handleMessageReactionRemoved.bind(this));

        // Room events
        this.on('room:user_joined', this.handleRoomUserJoined.bind(this));
        this.on('room:user_left', this.handleRoomUserLeft.bind(this));
        this.on('room:created', this.handleRoomCreated.bind(this));
        this.on('room:deleted', this.handleRoomDeleted.bind(this));

        // File events
        this.on('file:uploaded', this.handleFileUploaded.bind(this));
        this.on('file:processed', this.handleFileProcessed.bind(this));
        this.on('file:deleted', this.handleFileDeleted.bind(this));

        // System events
        this.on('system:maintenance', this.handleSystemMaintenance.bind(this));
        this.on('system:error', this.handleSystemError.bind(this));
        this.on('system:performance', this.handleSystemPerformance.bind(this));
    }

    // Event publishing methods
    async publishEvent(type, data) {
        const event = {
            type,
            data,
            timestamp: new Date().toISOString(),
            instance: process.env.INSTANCE_ID || 'default'
        };

        // Emit locally
        this.emit(type, data);

        // Publish to Redis for other instances
        try {
            await this.redis.publish('chat:events', JSON.stringify(event));
        } catch (error) {
            console.error('Error publishing event to Redis:', error);
        }

        // Log event
        this.logEvent(event);
    }

    // User Events
    async userConnected(userData) {
        await this.publishEvent('user:connected', {
            userId: userData.userId,
            username: userData.username,
            displayName: userData.displayName,
            avatar: userData.avatar,
            socketId: userData.socketId,
            roomId: userData.currentRoom
        });
    }

    async userDisconnected(userData) {
        await this.publishEvent('user:disconnected', {
            userId: userData.userId,
            username: userData.username,
            displayName: userData.displayName,
            roomId: userData.currentRoom
        });
    }

    async userStatusChanged(userData, newStatus) {
        await this.publishEvent('user:status_changed', {
            userId: userData.userId,
            username: userData.username,
            displayName: userData.displayName,
            oldStatus: userData.status,
            newStatus,
            roomId: userData.currentRoom
        });
    }

    async userTyping(userData, roomId) {
        await this.publishEvent('user:typing', {
            userId: userData.userId,
            username: userData.username,
            displayName: userData.displayName,
            roomId
        });
    }

    async userStoppedTyping(userData, roomId) {
        await this.publishEvent('user:stopped_typing', {
            userId: userData.userId,
            username: userData.username,
            displayName: userData.displayName,
            roomId
        });
    }

    // Message Events
    async messageSent(messageData) {
        await this.publishEvent('message:sent', {
            messageId: messageData.messageId,
            sender: messageData.sender,
            content: messageData.content,
            type: messageData.type,
            roomId: messageData.context.roomId,
            mentions: messageData.mentions,
            timestamp: messageData.createdAt
        });
    }

    async messageEdited(messageData, editedBy) {
        await this.publishEvent('message:edited', {
            messageId: messageData.messageId,
            sender: messageData.sender,
            oldContent: messageData.status.editHistory[messageData.status.editHistory.length - 1]?.content,
            newContent: messageData.content,
            roomId: messageData.context.roomId,
            editedBy,
            timestamp: messageData.updatedAt
        });
    }

    async messageDeleted(messageData, deletedBy) {
        await this.publishEvent('message:deleted', {
            messageId: messageData.messageId,
            sender: messageData.sender,
            roomId: messageData.context.roomId,
            deletedBy,
            timestamp: new Date()
        });
    }

    async messagePinned(messageData, pinnedBy) {
        await this.publishEvent('message:pinned', {
            messageId: messageData.messageId,
            sender: messageData.sender,
            content: messageData.content,
            roomId: messageData.context.roomId,
            pinnedBy,
            timestamp: new Date()
        });
    }

    async messageReactionAdded(messageData, reaction, userData) {
        await this.publishEvent('message:reaction_added', {
            messageId: messageData.messageId,
            sender: messageData.sender,
            roomId: messageData.context.roomId,
            reaction: {
                emoji: reaction.emoji,
                user: {
                    userId: userData.userId,
                    username: userData.username,
                    displayName: userData.displayName
                }
            },
            timestamp: new Date()
        });
    }

    async messageReactionRemoved(messageData, reaction, userData) {
        await this.publishEvent('message:reaction_removed', {
            messageId: messageData.messageId,
            sender: messageData.sender,
            roomId: messageData.context.roomId,
            reaction: {
                emoji: reaction.emoji,
                user: {
                    userId: userData.userId,
                    username: userData.username,
                    displayName: userData.displayName
                }
            },
            timestamp: new Date()
        });
    }

    // Room Events
    async roomUserJoined(userData, roomData) {
        await this.publishEvent('room:user_joined', {
            userId: userData.userId,
            username: userData.username,
            displayName: userData.displayName,
            avatar: userData.avatar,
            roomId: roomData.roomId,
            roomName: roomData.name,
            timestamp: new Date()
        });
    }

    async roomUserLeft(userData, roomData) {
        await this.publishEvent('room:user_left', {
            userId: userData.userId,
            username: userData.username,
            displayName: userData.displayName,
            roomId: roomData.roomId,
            roomName: roomData.name,
            timestamp: new Date()
        });
    }

    async roomCreated(roomData, createdBy) {
        await this.publishEvent('room:created', {
            roomId: roomData.roomId,
            name: roomData.name,
            description: roomData.description,
            type: roomData.type,
            category: roomData.category,
            createdBy,
            timestamp: new Date()
        });
    }

    async roomDeleted(roomData, deletedBy) {
        await this.publishEvent('room:deleted', {
            roomId: roomData.roomId,
            name: roomData.name,
            deletedBy,
            timestamp: new Date()
        });
    }

    // File Events
    async fileUploaded(fileData, userData) {
        await this.publishEvent('file:uploaded', {
            fileId: fileData.fileId,
            fileName: fileData.fileName,
            fileType: fileData.fileType,
            fileSize: fileData.fileSize,
            uploadedBy: {
                userId: userData.userId,
                username: userData.username,
                displayName: userData.displayName
            },
            roomId: fileData.context.roomId,
            timestamp: new Date()
        });
    }

    async fileProcessed(fileData) {
        await this.publishEvent('file:processed', {
            fileId: fileData.fileId,
            fileName: fileData.fileName,
            processingStatus: fileData.processing.status,
            mediaInfo: fileData.media,
            timestamp: new Date()
        });
    }

    async fileDeleted(fileData, deletedBy) {
        await this.publishEvent('file:deleted', {
            fileId: fileData.fileId,
            fileName: fileData.fileName,
            deletedBy,
            timestamp: new Date()
        });
    }

    // System Events
    async systemMaintenance(maintenanceData) {
        await this.publishEvent('system:maintenance', {
            type: maintenanceData.type,
            message: maintenanceData.message,
            duration: maintenanceData.duration,
            affectedServices: maintenanceData.affectedServices,
            timestamp: new Date()
        });
    }

    async systemError(errorData) {
        await this.publishEvent('system:error', {
            error: errorData.error,
            stack: errorData.stack,
            context: errorData.context,
            severity: errorData.severity,
            timestamp: new Date()
        });
    }

    async systemPerformance(performanceData) {
        await this.publishEvent('system:performance', {
            cpu: performanceData.cpu,
            memory: performanceData.memory,
            connections: performanceData.connections,
            responseTime: performanceData.responseTime,
            timestamp: new Date()
        });
    }

    // Event Handlers
    handleUserConnected(data) {
        console.log(`User connected: ${data.username} (${data.userId})`);
        // Additional handling logic
    }

    handleUserDisconnected(data) {
        console.log(`User disconnected: ${data.username} (${data.userId})`);
        // Additional handling logic
    }

    handleUserStatusChanged(data) {
        console.log(`User status changed: ${data.username} - ${data.oldStatus} -> ${data.newStatus}`);
        // Additional handling logic
    }

    handleUserTyping(data) {
        console.log(`User typing: ${data.username} in room ${data.roomId}`);
        // Additional handling logic
    }

    handleUserStoppedTyping(data) {
        console.log(`User stopped typing: ${data.username} in room ${data.roomId}`);
        // Additional handling logic
    }

    handleMessageSent(data) {
        console.log(`Message sent: ${data.sender.username} in room ${data.roomId}`);
        // Additional handling logic
    }

    handleMessageEdited(data) {
        console.log(`Message edited: ${data.sender.username} in room ${data.roomId}`);
        // Additional handling logic
    }

    handleMessageDeleted(data) {
        console.log(`Message deleted: ${data.sender.username} in room ${data.roomId}`);
        // Additional handling logic
    }

    handleMessagePinned(data) {
        console.log(`Message pinned: ${data.sender.username} in room ${data.roomId}`);
        // Additional handling logic
    }

    handleMessageReactionAdded(data) {
        console.log(`Reaction added: ${data.reaction.emoji} by ${data.reaction.user.username}`);
        // Additional handling logic
    }

    handleMessageReactionRemoved(data) {
        console.log(`Reaction removed: ${data.reaction.emoji} by ${data.reaction.user.username}`);
        // Additional handling logic
    }

    handleRoomUserJoined(data) {
        console.log(`User joined room: ${data.username} -> ${data.roomName}`);
        // Additional handling logic
    }

    handleRoomUserLeft(data) {
        console.log(`User left room: ${data.username} <- ${data.roomName}`);
        // Additional handling logic
    }

    handleRoomCreated(data) {
        console.log(`Room created: ${data.name} (${data.roomId})`);
        // Additional handling logic
    }

    handleRoomDeleted(data) {
        console.log(`Room deleted: ${data.name} (${data.roomId})`);
        // Additional handling logic
    }

    handleFileUploaded(data) {
        console.log(`File uploaded: ${data.fileName} by ${data.uploadedBy.username}`);
        // Additional handling logic
    }

    handleFileProcessed(data) {
        console.log(`File processed: ${data.fileName} - ${data.processingStatus}`);
        // Additional handling logic
    }

    handleFileDeleted(data) {
        console.log(`File deleted: ${data.fileName} by ${data.deletedBy}`);
        // Additional handling logic
    }

    handleSystemMaintenance(data) {
        console.log(`System maintenance: ${data.type} - ${data.message}`);
        // Additional handling logic
    }

    handleSystemError(data) {
        console.error(`System error: ${data.error}`, data);
        // Additional handling logic
    }

    handleSystemPerformance(data) {
        console.log(`System performance: CPU ${data.cpu}%, Memory ${data.memory}%`);
        // Additional handling logic
    }

    // Utility methods
    logEvent(event) {
        // Log event to database or file
        console.log(`[EVENT] ${event.type}:`, event.data);
    }

    async getEventHistory(type, limit = 100) {
        try {
            const events = await this.redis.lrange(`events:${type}`, 0, limit - 1);
            return events.map(event => JSON.parse(event));
        } catch (error) {
            console.error('Error getting event history:', error);
            return [];
        }
    }

    async clearEventHistory(type) {
        try {
            await this.redis.del(`events:${type}`);
        } catch (error) {
            console.error('Error clearing event history:', error);
        }
    }

    // Cleanup
    async cleanup() {
        try {
            await this.redis.quit();
        } catch (error) {
            console.error('Error during cleanup:', error);
        }
    }
}

module.exports = new EventService(); 