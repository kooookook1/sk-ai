


 * ZERO Hacking Hub - Advanced Group Chat System
 * 
 * A comprehensive real-time chat system with file sharing, voice messages,
 * reactions, and interactive features.
 */

class GroupChatSystem {
    constructor() {
        this.socket = null;
        this.currentUser = null;
        this.currentRoom = 'general';
        this.rooms = {};
        this.messages = [];
        this.users = new Map();
        this.isTyping = false;
        this.typingTimeout = null;
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.isRecording = false;
        this.notifications = [];
        
        this.init();
    }

    async init() {
        await this.loadSocketIO();
        this.setupEventListeners();
        this.initializeUI();
        this.connectToServer();
        this.setupNotifications();
        this.setupVoiceRecording();
        this.setupFileUpload();
        this.setupInteractionChecker();
    }

    async loadSocketIO() {
        return new Promise((resolve) => {
            if (window.io) {
                resolve();
                return;
            }

            const script = document.createElement('script');
            script.src = 'https://cdn.socket.io/4.7.4/socket.io.min.js';
            script.onload = resolve;
            document.head.appendChild(script);
        });
    }

    connectToServer() {
        this.socket = io('http://localhost:12000');

        this.socket.on('connect', () => {
            console.log('Connected to chat server');
            this.showNotification('تم الاتصال بنجاح', 'success');
        });

        this.socket.on('userInfo', (user) => {
            this.currentUser = user;
            this.updateUserInfo();
        });

        this.socket.on('availableRooms', (rooms) => {
            this.rooms = rooms.reduce((acc, room) => {
                acc[room.id] = room;
                return acc;
            }, {});
            this.renderRooms();
        });

        this.socket.on('recentMessages', (messages) => {
            this.messages = messages;
            this.renderMessages();
        });

        this.socket.on('newMessage', (message) => {
            this.messages.push(message);
            this.renderMessage(message);
            this.showMessageNotification(message);
            this.scrollToBottom();
        });

        this.socket.on('userJoined', (user) => {
            this.showNotification(`${user.name} انضم للمحادثة`, 'info');
            this.renderUserJoined(user);
        });

        this.socket.on('userLeft', (user) => {
            this.showNotification(`${user.name} غادر المحادثة`, 'warning');
            this.renderUserLeft(user);
        });

        this.socket.on('userTyping', (data) => {
            this.showTypingIndicator(data);
        });

        this.socket.on('messageReaction', (data) => {
            this.updateMessageReaction(data);
        });

        this.socket.on('disconnect', () => {
            this.showNotification('انقطع الاتصال', 'error');
        });
    }

    setupEventListeners() {
        // Message input
        const messageInput = document.getElementById('message-input');
        if (messageInput) {
            messageInput.addEventListener('input', (e) => {
                this.handleTyping(e.target.value.length > 0);
            });

            messageInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
            });
        }

        // Send button
        const sendBtn = document.getElementById('send-btn');
        if (sendBtn) {
            sendBtn.addEventListener('click', () => this.sendMessage());
        }

        // File upload
        const fileInput = document.getElementById('file-input');
        if (fileInput) {
            fileInput.addEventListener('change', (e) => this.handleFileUpload(e));
        }

        // Voice recording
        const voiceBtn = document.getElementById('voice-btn');
        if (voiceBtn) {
            voiceBtn.addEventListener('mousedown', () => this.startVoiceRecording());
            voiceBtn.addEventListener('mouseup', () => this.stopVoiceRecording());
            voiceBtn.addEventListener('mouseleave', () => this.stopVoiceRecording());
        }

        // Room switching
        document.addEventListener('click', (e) => {
            if (e.target.closest('.room-item')) {
                const roomId = e.target.closest('.room-item').dataset.roomId;
                this.switchRoom(roomId);
            }
        });

        // Theme toggle
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => this.toggleTheme());
        }

        // Fast messenger
        const fastMessenger = document.getElementById('fast-messenger');
        if (fastMessenger) {
            fastMessenger.addEventListener('click', () => this.openFastMessenger());
        }

        // Interaction checker
        const checkerBtn = document.getElementById('interaction-checker-btn');
        if (checkerBtn) {
            checkerBtn.addEventListener('click', () => this.runInteractionCheck());
        }
    }

    initializeUI() {
        this.createChatInterface();
        this.loadTheme();
    }

    createChatInterface() {
        const chatContainer = document.createElement('div');
        chatContainer.className = 'group-chat-container';
        chatContainer.innerHTML = `
            <div class="chat-header">
                <h1>
                    <i class="fas fa-comments"></i>
                    نظام المحادثة الجماعية
                </h1>
                <div class="header-actions">
                    <button class="btn" id="theme-toggle">
                        <i class="fas fa-moon"></i>
                    </button>
                    <button class="btn" id="interaction-checker-btn">
                        <i class="fas fa-check-circle"></i>
                    </button>
                    <button class="btn" onclick="groupChat.close()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
            
            <div class="chat-main">
                <div class="chat-sidebar">
                    <div class="room-list" id="room-list">
                        <!-- Rooms will be rendered here -->
                    </div>
                    <div class="user-list" id="user-list">
                        <!-- Online users will be shown here -->
                    </div>
                </div>
                
                <div class="chat-area">
                    <div class="messages-container" id="messages-container">
                        <!-- Messages will be rendered here -->
                    </div>
                    
                    <div class="chat-input-area">
                        <div class="input-container">
                            <textarea 
                                id="message-input" 
                                class="chat-textarea" 
                                placeholder="اكتب رسالتك هنا..."
                                rows="1"
                            ></textarea>
                            <div class="input-actions">
                                <button class="input-btn secondary" id="file-btn" onclick="document.getElementById('file-input').click()">
                                    <i class="fas fa-paperclip"></i>
                                </button>
                                <button class="input-btn secondary" id="voice-btn">
                                    <i class="fas fa-microphone"></i>
                                </button>
                                <button class="input-btn send-btn" id="send-btn">
                                    <i class="fas fa-paper-plane"></i>
                                </button>
                            </div>
                        </div>
                        <input type="file" id="file-input" style="display: none;" multiple>
                    </div>
                </div>
            </div>
            
            <button class="fast-messenger" id="fast-messenger">
                <i class="fas fa-bolt"></i>
            </button>
        `;

        document.body.appendChild(chatContainer);
    }

    renderRooms() {
        const roomList = document.getElementById('room-list');
        if (!roomList) return;

        roomList.innerHTML = Object.values(this.rooms).map(room => `
            <div class="room-item ${room.id === this.currentRoom ? 'active' : ''}" data-room-id="${room.id}">
                <div class="room-name">${room.name}</div>
                <div class="room-description">${room.description}</div>
                <div class="room-stats">
                    <span class="user-count">${room.userCount} مستخدم</span>
                    <span>${room.messageCount} رسالة</span>
                </div>
            </div>
        `).join('');
    }

    renderMessages() {
        const container = document.getElementById('messages-container');
        if (!container) return;

        container.innerHTML = this.messages.map(message => this.createMessageHTML(message)).join('');
        this.scrollToBottom();
    }

    renderMessage(message) {
        const container = document.getElementById('messages-container');
        if (!container) return;

        const messageElement = document.createElement('div');
        messageElement.innerHTML = this.createMessageHTML(message);
        container.appendChild(messageElement.firstElementChild);
    }

    createMessageHTML(message) {
        const isOwnMessage = message.userId === this.currentUser?.id;
        const messageClass = isOwnMessage ? 'message own-message' : 'message';
        const time = new Date(message.timestamp).toLocaleTimeString('ar-SA', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });

        let contentHTML = '';
        
        switch (message.type) {
            case 'text':
                contentHTML = `<div class="message-text">${this.escapeHTML(message.content)}</div>`;
                break;
            case 'file':
                contentHTML = `
                    <div class="message-text">${this.escapeHTML(message.content)}</div>
                    <div class="message-file">
                        <div class="file-icon">
                            <i class="fas ${this.getFileIcon(message.fileType)}"></i>
                        </div>
                        <div class="file-info">
                            <div class="file-name">${message.content}</div>
                            <div class="file-size">${this.formatFileSize(message.fileSize)}</div>
                        </div>
                        <button class="file-download" onclick="groupChat.downloadFile('${message.fileUrl}', '${message.content}')">
                            <i class="fas fa-download"></i>
                        </button>
                    </div>
                `;
                break;
            case 'image':
                contentHTML = `
                    <div class="message-text">${this.escapeHTML(message.content)}</div>
                    <img src="${message.fileUrl}" alt="صورة" class="message-image" onclick="groupChat.openImageModal('${message.fileUrl}')">
                `;
                break;
            case 'voice':
                contentHTML = `
                    <div class="message-text">${this.escapeHTML(message.content)}</div>
                    <div class="voice-message">
                        <div class="voice-controls">
                            <button class="voice-play" onclick="groupChat.playVoiceMessage('${message.voiceUrl}')">
                                <i class="fas fa-play"></i>
                            </button>
                            <span class="voice-duration">${this.formatDuration(message.duration)}</span>
                        </div>
                    </div>
                `;
                break;
        }

        const reactionsHTML = this.createReactionsHTML(message);

        return `
            <div class="${messageClass}" data-message-id="${message.id}">
                <div class="message-content">
                    <img src="${message.userAvatar}" alt="${message.userName}" class="message-avatar">
                    <div class="message-bubble">
                        <div class="message-header">
                            <span class="message-user">${this.escapeHTML(message.userName)}</span>
                            <span class="message-time">${time}</span>
                        </div>
                        ${contentHTML}
                        ${reactionsHTML}
                    </div>
                </div>
            </div>
        `;
    }

    createReactionsHTML(message) {
        if (!message.reactions || Object.keys(message.reactions).length === 0) {
            return `
                <div class="message-reactions">
                    <div class="reaction" onclick="groupChat.addReaction('${message.id}', '❤️')">❤️</div>
                    <div class="reaction" onclick="groupChat.addReaction('${message.id}', '👍')">👍</div>
                    <div class="reaction" onclick="groupChat.addReaction('${message.id}', '😂')">😂</div>
                    <div class="reaction" onclick="groupChat.addReaction('${message.id}', '😮')">😮</div>
                </div>
            `;
        }

        const reactions = Object.entries(message.reactions).map(([emoji, users]) => `
            <div class="reaction" onclick="groupChat.addReaction('${message.id}', '${emoji}')">
                <span>${emoji}</span>
                <span class="reaction-count">${users.length}</span>
            </div>
        `).join('');

        return `<div class="message-reactions">${reactions}</div>`;
    }

    sendMessage() {
        const input = document.getElementById('message-input');
        const content = input.value.trim();
        
        if (!content) return;

        this.socket.emit('sendMessage', { content });
        input.value = '';
        input.style.height = 'auto';
        this.handleTyping(false);
    }

    handleTyping(isTyping) {
        if (this.isTyping !== isTyping) {
            this.isTyping = isTyping;
            this.socket.emit('typing', isTyping);
        }

        if (this.typingTimeout) {
            clearTimeout(this.typingTimeout);
        }

        if (isTyping) {
            this.typingTimeout = setTimeout(() => {
                this.handleTyping(false);
            }, 3000);
        }
    }

    showTypingIndicator(data) {
        const container = document.getElementById('messages-container');
        const existingIndicator = container.querySelector('.typing-indicator');
        
        if (existingIndicator) {
            existingIndicator.remove();
        }

        if (data.isTyping) {
            const indicator = document.createElement('div');
            indicator.className = 'typing-indicator';
            indicator.textContent = `${data.userName} يكتب الآن...`;
            container.appendChild(indicator);
            this.scrollToBottom();
        }
    }

    async handleFileUpload(event) {
        const files = event.target.files;
        if (!files.length) return;

        for (const file of files) {
            await this.uploadFile(file);
        }

        event.target.value = '';
    }

    async uploadFile(file) {
        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await fetch('/upload', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();
            
            if (result.success) {
                this.socket.emit('uploadFile', {
                    fileName: result.fileName,
                    fileUrl: result.fileUrl,
                    fileType: result.fileType,
                    fileSize: result.fileSize
                });
            }
        } catch (error) {
            this.showNotification('فشل في رفع الملف', 'error');
        }
    }

    setupVoiceRecording() {
        navigator.mediaDevices.getUserMedia({ audio: true })
            .then(stream => {
                this.mediaRecorder = new MediaRecorder(stream);
                
                this.mediaRecorder.ondataavailable = (event) => {
                    this.audioChunks.push(event.data);
                };

                this.mediaRecorder.onstop = async () => {
                    const audioBlob = new Blob(this.audioChunks, { type: 'audio/wav' });
                    await this.uploadVoiceMessage(audioBlob);
                    this.audioChunks = [];
                };
            })
            .catch(error => {
                console.error('Error accessing microphone:', error);
                this.showNotification('لا يمكن الوصول للميكروفون', 'error');
            });
    }

    startVoiceRecording() {
        if (!this.mediaRecorder) return;

        this.isRecording = true;
        this.mediaRecorder.start();
        
        const voiceBtn = document.getElementById('voice-btn');
        voiceBtn.innerHTML = '<i class="fas fa-stop"></i>';
        voiceBtn.style.background = 'var(--chat-danger)';
        
        this.showNotification('جاري التسجيل...', 'info');
    }

    stopVoiceRecording() {
        if (!this.mediaRecorder || !this.isRecording) return;

        this.isRecording = false;
        this.mediaRecorder.stop();
        
        const voiceBtn = document.getElementById('voice-btn');
        voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        voiceBtn.style.background = '';
    }

    async uploadVoiceMessage(audioBlob) {
        const formData = new FormData();
        formData.append('voice', audioBlob, 'voice-message.wav');
        formData.append('duration', this.mediaRecorder.timeSlice || 0);

        try {
            const response = await fetch('/upload-voice', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();
            
            if (result.success) {
                this.socket.emit('uploadVoice', {
                    voiceUrl: result.voiceUrl,
                    duration: result.duration
                });
            }
        } catch (error) {
            this.showNotification('فشل في رفع الرسالة الصوتية', 'error');
        }
    }

    switchRoom(roomId) {
        if (roomId === this.currentRoom) return;

        this.currentRoom = roomId;
        this.socket.emit('joinRoom', roomId);
        
        // Update UI
        document.querySelectorAll('.room-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-room-id="${roomId}"]`).classList.add('active');
        
        // Clear messages and show loading
        const container = document.getElementById('messages-container');
        container.innerHTML = '<div class="loading-spinner"></div>';
    }

    addReaction(messageId, reaction) {
        this.socket.emit('addReaction', { messageId, reaction });
    }

    updateMessageReaction(data) {
        const messageElement = document.querySelector(`[data-message-id="${data.messageId}"]`);
        if (!messageElement) return;

        // Update reactions display
        const reactionsContainer = messageElement.querySelector('.message-reactions');
        if (reactionsContainer) {
            // This is a simplified update - in a real app you'd update the specific reaction
            reactionsContainer.innerHTML = this.createReactionsHTML({ reactions: {} });
        }
    }

    setupNotifications() {
        if ('Notification' in window) {
            Notification.requestPermission();
        }
    }

    showNotification(message, type = 'info') {
        // Browser notification
        if (Notification.permission === 'granted') {
            new Notification('نظام المحادثة', {
                body: message,
                icon: '/images/chat-icon.png'
            });
        }

        // In-app notification
        const notification = document.createElement('div');
        notification.className = `chat-notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-header">
                <span class="notification-title">${this.getNotificationTitle(type)}</span>
                <button class="notification-close" onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
            <div class="notification-content">${message}</div>
        `;

        document.body.appendChild(notification);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }

    getNotificationTitle(type) {
        const titles = {
            success: 'نجح',
            error: 'خطأ',
            warning: 'تحذير',
            info: 'معلومات'
        };
        return titles[type] || 'إشعار';
    }

    showMessageNotification(message) {
        if (message.userId === this.currentUser?.id) return;
        
        this.showNotification(`رسالة جديدة من ${message.userName}: ${message.content.substring(0, 50)}...`);
    }

    setupInteractionChecker() {
        this.interactionChecker = {
            socket: false,
            fileUpload: false,
            voiceRecording: false,
            notifications: false
        };
    }

    async runInteractionCheck() {
        const checker = document.createElement('div');
        checker.className = 'interaction-checker';
        checker.innerHTML = `
            <div class="checker-title">فحص التفاعل</div>
            <div class="checker-status" id="checker-status">
                <div class="status-item">
                    <span class="status-name">الاتصال</span>
                    <div class="status-indicator" id="socket-status"></div>
                </div>
                <div class="status-item">
                    <span class="status-name">رفع الملفات</span>
                    <div class="status-indicator" id="file-status"></div>
                </div>
                <div class="status-item">
                    <span class="status-name">التسجيل الصوتي</span>
                    <div class="status-indicator" id="voice-status"></div>
                </div>
                <div class="status-item">
                    <span class="status-name">الإشعارات</span>
                    <div class="status-indicator" id="notification-status"></div>
                </div>
            </div>
            <button class="btn" onclick="this.parentElement.remove()">إغلاق</button>
        `;

        document.body.appendChild(checker);

        // Run checks
        this.checkSocketConnection();
        this.checkFileUpload();
        this.checkVoiceRecording();
        this.checkNotifications();
    }

    checkSocketConnection() {
        const indicator = document.getElementById('socket-status');
        if (this.socket && this.socket.connected) {
            indicator.classList.add('success');
            this.interactionChecker.socket = true;
        } else {
            indicator.classList.add('error');
        }
    }

    async checkFileUpload() {
        const indicator = document.getElementById('file-status');
        try {
            const testFile = new File(['test'], 'test.txt', { type: 'text/plain' });
            const formData = new FormData();
            formData.append('file', testFile);
            
            const response = await fetch('/upload', { method: 'POST', body: formData });
            if (response.ok) {
                indicator.classList.add('success');
                this.interactionChecker.fileUpload = true;
            } else {
                indicator.classList.add('error');
            }
        } catch (error) {
            indicator.classList.add('error');
        }
    }

    checkVoiceRecording() {
        const indicator = document.getElementById('voice-status');
        if (this.mediaRecorder) {
            indicator.classList.add('success');
            this.interactionChecker.voiceRecording = true;
        } else {
            indicator.classList.add('error');
        }
    }

    checkNotifications() {
        const indicator = document.getElementById('notification-status');
        if ('Notification' in window && Notification.permission === 'granted') {
            indicator.classList.add('success');
            this.interactionChecker.notifications = true;
        } else {
            indicator.classList.add('error');
        }
    }

    openFastMessenger() {
        // Create a quick message modal
        const modal = document.createElement('div');
        modal.className = 'fast-messenger-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <h3>رسالة سريعة</h3>
                <textarea placeholder="اكتب رسالتك السريعة..."></textarea>
                <div class="modal-actions">
                    <button onclick="groupChat.sendQuickMessage(this.parentElement.parentElement.querySelector('textarea').value)">إرسال</button>
                    <button onclick="this.parentElement.parentElement.parentElement.remove()">إلغاء</button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    sendQuickMessage(content) {
        if (content.trim()) {
            this.socket.emit('sendMessage', { content: content.trim() });
        }
        document.querySelector('.fast-messenger-modal').remove();
    }

    downloadFile(url, filename) {
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    openImageModal(imageUrl) {
        const modal = document.createElement('div');
        modal.className = 'image-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <img src="${imageUrl}" alt="صورة">
                <button onclick="this.parentElement.parentElement.remove()">إغلاق</button>
            </div>
        `;
        document.body.appendChild(modal);
    }

    playVoiceMessage(voiceUrl) {
        const audio = new Audio(voiceUrl);
        audio.play();
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('chat-theme', newTheme);
        
        const icon = document.querySelector('#theme-toggle i');
        icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('chat-theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        
        const icon = document.querySelector('#theme-toggle i');
        if (icon) {
            icon.className = savedTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        }
    }

    updateUserInfo() {
        // Update user info display if needed
        console.log('Current user:', this.currentUser);
    }

    scrollToBottom() {
        const container = document.getElementById('messages-container');
        if (container) {
            container.scrollTop = container.scrollHeight;
        }
    }

    escapeHTML(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    getFileIcon(mimeType) {
        if (mimeType.startsWith('image/')) return 'fa-image';
        if (mimeType.startsWith('video/')) return 'fa-video';
        if (mimeType.startsWith('audio/')) return 'fa-music';
        if (mimeType.includes('pdf')) return 'fa-file-pdf';
        if (mimeType.includes('word')) return 'fa-file-word';
        if (mimeType.includes('excel')) return 'fa-file-excel';
        if (mimeType.includes('zip') || mimeType.includes('rar')) return 'fa-file-archive';
        return 'fa-file';
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    formatDuration(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }

    close() {
        if (this.socket) {
            this.socket.disconnect();
        }
        const container = document.querySelector('.group-chat-container');
        if (container) {
            container.remove();
        }
    }
}

// Initialize the chat system when the page loads
let groupChat;

document.addEventListener('DOMContentLoaded', () => {
    // Add Font Awesome for icons
    if (!document.querySelector('link[href*="font-awesome"]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css';
        document.head.appendChild(link);
    }

    // Initialize chat system
    groupChat = new GroupChatSystem();
});

// Global functions for HTML onclick handlers
window.groupChat = groupChat; 