const Message = require('../models/Message');
const User = require('../models/User');
const Room = require('../models/Room');
const Session = require('../models/Session');
const EventService = require('./EventService');
const FileService = require('./FileService');
const { v4: uuidv4 } = require('uuid');

class ChatService {
    constructor() {
        this.typingUsers = new Map(); // roomId -> Set of typing users
        this.onlineUsers = new Map(); // userId -> session data
        this.roomSessions = new Map(); // roomId -> Set of user sessions
    }

    // Message handling
    async sendMessage(messageData, userData) {
        try {
            const messageId = uuidv4();
            
            // Create message object
            const message = new Message({
                messageId,
                sender: {
                    userId: userData.userId,
                    username: userData.username,
                    displayName: userData.displayName,
                    avatar: userData.avatar
                },
                content: messageData.content,
                type: messageData.type || 'text',
                context: {
                    roomId: messageData.roomId,
                    roomType: messageData.roomType || 'public',
                    isDirectMessage: messageData.isDirectMessage || false,
                    recipientId: messageData.recipientId,
                    threadId: messageData.threadId,
                    replyTo: messageData.replyTo
                },
                mentions: messageData.mentions || [],
                media: messageData.media || { files: [] }
            });

            // Process mentions
            if (messageData.content) {
                message.mentions = this.extractMentions(messageData.content);
            }

            // Set self-destruct if specified
            if (messageData.selfDestructDuration) {
                message.setSelfDestruct(messageData.selfDestructDuration);
            }

            // Save message
            await message.save();

            // Update user stats
            await this.updateUserMessageStats(userData.userId);

            // Publish event
            await EventService.messageSent(message);

            return message;
        } catch (error) {
            console.error('Send message error:', error);
            throw error;
        }
    }

    // Extract mentions from content
    extractMentions(content) {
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

    // Reply to message
    async replyToMessage(messageId, replyData, userData) {
        try {
            const originalMessage = await Message.findOne({ messageId });
            if (!originalMessage) {
                throw new Error('Original message not found');
            }

            const threadId = originalMessage.context.threadId || originalMessage.messageId;

            const replyMessage = await this.sendMessage({
                ...replyData,
                roomId: originalMessage.context.roomId,
                threadId,
                replyTo: {
                    messageId: originalMessage.messageId,
                    senderName: originalMessage.sender.displayName,
                    content: originalMessage.content.substring(0, 100)
                }
            }, userData);

            // Update reply count
            originalMessage.analytics.replyCount += 1;
            await originalMessage.save();

            return replyMessage;
        } catch (error) {
            console.error('Reply error:', error);
            throw error;
        }
    }

    // Edit message
    async editMessage(messageId, newContent, userData) {
        try {
            const message = await Message.findOne({ messageId });
            if (!message) {
                throw new Error('Message not found');
            }

            // Check permissions
            if (message.sender.userId !== userData.userId && userData.role !== 'admin') {
                throw new Error('Permission denied');
            }

            // Edit message
            await message.edit(newContent, userData.userId);

            // Process new mentions
            const newMentions = this.extractMentions(newContent);
            message.mentions = newMentions;
            await message.save();

            // Publish event
            await EventService.messageEdited(message, userData.userId);

            return message;
        } catch (error) {
            console.error('Edit message error:', error);
            throw error;
        }
    }

    // Delete message
    async deleteMessage(messageId, userData) {
        try {
            const message = await Message.findOne({ messageId });
            if (!message) {
                throw new Error('Message not found');
            }

            // Check permissions
            if (message.sender.userId !== userData.userId && userData.role !== 'admin') {
                throw new Error('Permission denied');
            }

            // Mark as deleted
            message.status.isDeleted = true;
            message.status.deletedAt = new Date();
            message.status.deletedBy = userData.userId;
            await message.save();

            // Publish event
            await EventService.messageDeleted(message, userData.userId);

            return true;
        } catch (error) {
            console.error('Delete message error:', error);
            throw error;
        }
    }

    // Pin message
    async pinMessage(messageId, userData) {
        try {
            const message = await Message.findOne({ messageId });
            if (!message) {
                throw new Error('Message not found');
            }

            // Check permissions
            if (!this.hasPermission(userData, 'pin_messages', message.context.roomId)) {
                throw new Error('Permission denied');
            }

            // Pin message
            await message.pin(userData.userId);

            // Update room pinned messages
            const room = await Room.findOne({ roomId: message.context.roomId });
            if (room) {
                await room.pinMessage(messageId, userData.userId);
            }

            // Publish event
            await EventService.messagePinned(message, userData.userId);

            return message;
        } catch (error) {
            console.error('Pin message error:', error);
            throw error;
        }
    }

    // Add reaction
    async addReaction(messageId, emoji, userData) {
        try {
            const message = await Message.findOne({ messageId });
            if (!message) {
                throw new Error('Message not found');
            }

            // Add reaction
            await message.addReaction(userData.userId, userData.username, userData.displayName, emoji);

            // Update user stats
            await this.updateUserReactionStats(userData.userId, 'given');

            // Publish event
            await EventService.messageReactionAdded(message, { emoji }, userData);

            return message;
        } catch (error) {
            console.error('Add reaction error:', error);
            throw error;
        }
    }

    // Remove reaction
    async removeReaction(messageId, emoji, userData) {
        try {
            const message = await Message.findOne({ messageId });
            if (!message) {
                throw new Error('Message not found');
            }

            // Remove reaction
            await message.removeReaction(userData.userId, emoji);

            // Publish event
            await EventService.messageReactionRemoved(message, { emoji }, userData);

            return message;
        } catch (error) {
            console.error('Remove reaction error:', error);
            throw error;
        }
    }

    // Mark message as read
    async markMessageAsRead(messageId, userData) {
        try {
            const message = await Message.findOne({ messageId });
            if (!message) {
                throw new Error('Message not found');
            }

            await message.markAsRead(userData.userId, userData.username);
            return message;
        } catch (error) {
            console.error('Mark as read error:', error);
            throw error;
        }
    }

    // Typing indicators
    async startTyping(userData, roomId) {
        try {
            // Update session
            const session = await Session.findOne({ userId: userData.userId, isActive: true });
            if (session) {
                await session.startTyping(roomId);
            }

            // Update typing users map
            if (!this.typingUsers.has(roomId)) {
                this.typingUsers.set(roomId, new Set());
            }
            this.typingUsers.get(roomId).add(userData.userId);

            // Publish event
            await EventService.userTyping(userData, roomId);

            return true;
        } catch (error) {
            console.error('Start typing error:', error);
            throw error;
        }
    }

    async stopTyping(userData, roomId) {
        try {
            // Update session
            const session = await Session.findOne({ userId: userData.userId, isActive: true });
            if (session) {
                await session.stopTyping();
            }

            // Update typing users map
            if (this.typingUsers.has(roomId)) {
                this.typingUsers.get(roomId).delete(userData.userId);
            }

            // Publish event
            await EventService.userStoppedTyping(userData, roomId);

            return true;
        } catch (error) {
            console.error('Stop typing error:', error);
            throw error;
        }
    }

    // Get typing users for a room
    getTypingUsers(roomId) {
        const typingUsers = this.typingUsers.get(roomId) || new Set();
        return Array.from(typingUsers);
    }

    // Room management
    async joinRoom(userData, roomId) {
        try {
            const room = await Room.findOne({ roomId });
            if (!room) {
                throw new Error('Room not found');
            }

            // Check if user is banned
            if (room.isUserBanned(userData.userId)) {
                throw new Error('You are banned from this room');
            }

            // Add user to room
            await room.addMember(userData.userId);

            // Update session
            const session = await Session.findOne({ userId: userData.userId, isActive: true });
            if (session) {
                await session.joinRoom(roomId, room.name);
            }

            // Publish event
            await EventService.roomUserJoined(userData, room);

            return room;
        } catch (error) {
            console.error('Join room error:', error);
            throw error;
        }
    }

    async leaveRoom(userData, roomId) {
        try {
            const room = await Room.findOne({ roomId });
            if (!room) {
                throw new Error('Room not found');
            }

            // Remove user from room
            await room.removeMember(userData.userId);

            // Update session
            const session = await Session.findOne({ userId: userData.userId, isActive: true });
            if (session) {
                await session.leaveRoom();
            }

            // Publish event
            await EventService.roomUserLeft(userData, room);

            return true;
        } catch (error) {
            console.error('Leave room error:', error);
            throw error;
        }
    }

    // Get room messages
    async getRoomMessages(roomId, limit = 50, offset = 0) {
        try {
            const messages = await Message.findByRoom(roomId, limit, offset);
            return messages.reverse(); // Return in chronological order
        } catch (error) {
            console.error('Get room messages error:', error);
            throw error;
        }
    }

    // Get thread messages
    async getThreadMessages(threadId) {
        try {
            return await Message.findThreadMessages(threadId);
        } catch (error) {
            console.error('Get thread messages error:', error);
            throw error;
        }
    }

    // Get direct messages
    async getDirectMessages(user1Id, user2Id, limit = 50) {
        try {
            return await Message.findDirectMessages(user1Id, user2Id, limit);
        } catch (error) {
            console.error('Get direct messages error:', error);
            throw error;
        }
    }

    // Search messages
    async searchMessages(query, options = {}) {
        try {
            const searchQuery = {
                $or: [
                    { content: { $regex: query, $options: 'i' } },
                    { 'sender.displayName': { $regex: query, $options: 'i' } },
                    { 'sender.username': { $regex: query, $options: 'i' } }
                ],
                'status.isDeleted': false
            };

            if (options.roomId) {
                searchQuery['context.roomId'] = options.roomId;
            }

            if (options.userId) {
                searchQuery['sender.userId'] = options.userId;
            }

            if (options.type) {
                searchQuery.type = options.type;
            }

            return await Message.find(searchQuery)
                .sort({ createdAt: -1 })
                .limit(options.limit || 50)
                .skip(options.offset || 0);
        } catch (error) {
            console.error('Search messages error:', error);
            throw error;
        }
    }

    // Get mentions for user
    async getUserMentions(userId, limit = 20) {
        try {
            return await Message.findMentions(userId, limit);
        } catch (error) {
            console.error('Get user mentions error:', error);
            throw error;
        }
    }

    // Update user statistics
    async updateUserMessageStats(userId) {
        try {
            await User.findByIdAndUpdate(userId, {
                $inc: { 'stats.messagesSent': 1 }
            });
        } catch (error) {
            console.error('Update user message stats error:', error);
        }
    }

    async updateUserReactionStats(userId, type) {
        try {
            const updateField = type === 'given' ? 'stats.reactionsGiven' : 'stats.reactionsReceived';
            await User.findByIdAndUpdate(userId, {
                $inc: { [updateField]: 1 }
            });
        } catch (error) {
            console.error('Update user reaction stats error:', error);
        }
    }

    // Check permissions
    async hasPermission(userData, permission, roomId = null) {
        try {
            if (userData.role === 'admin' || userData.role === 'superadmin') {
                return true;
            }

            if (roomId) {
                const room = await Room.findOne({ roomId });
                if (room) {
                    return room.hasPermission(userData.userId, permission);
                }
            }

            return userData.permissions?.includes(permission) || false;
        } catch (error) {
            console.error('Permission check error:', error);
            return false;
        }
    }

    // Cleanup expired messages
    async cleanupExpiredMessages() {
        try {
            const result = await Message.cleanupExpiredMessages();
            console.log(`Cleaned up expired messages: ${result.modifiedCount}`);
            return result.modifiedCount;
        } catch (error) {
            console.error('Cleanup expired messages error:', error);
            throw error;
        }
    }

    // Get chat statistics
    async getChatStats() {
        try {
            const stats = {
                totalMessages: await Message.countDocuments(),
                totalUsers: await User.countDocuments(),
                totalRooms: await Room.countDocuments(),
                activeSessions: await Session.countDocuments({ isActive: true }),
                messagesToday: await Message.countDocuments({
                    createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
                })
            };

            return stats;
        } catch (error) {
            console.error('Get chat stats error:', error);
            throw error;
        }
    }
}

module.exports = new ChatService(); 