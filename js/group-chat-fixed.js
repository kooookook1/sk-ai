/**
 * ZERO Hacking Hub - Advanced Group Chat System (Fixed Version)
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
        console.log('Connecting to server at http://localhost:12000');
        this.socket = io('http://localhost:12000');

        this.socket.on('connect', () => {
            console.log('Connected to chat server');
            this.showNotification('تم الاتصال بنجاح! 🎉', 'success');
        });

        this.socket.on('connect_error', (error) => {
            console.error('Connection error:', error);
            this.showNotification('فشل في الاتصال بالسيرفر', 'error');
        });

        this.socket.on('userInfo', (user) => {
            console.log('Received user info:', user);
            this.currentUser = user;
            this.updateUserInfo();
        });

        this.socket.on('availableRooms', (rooms) => {
            console.log('Available rooms:', rooms);
            this.rooms = rooms.reduce((acc, room) => {
                acc[room.id] = room;
                return acc;
            }, {});
            this.renderRooms();
        });

        this.socket.on('recentMessages', (messages) => {
            console.log('Recent messages:', messages);
            this.messages = messages;
            this.renderMessages();
        });

        this.socket.on('roomMessages', (messages) => {
            console.log('Room messages:', messages);
            this.messages = messages;
            this.renderMessages();
        });

        this.socket.on('newMessage', (message) => {
            console.log('New message:', message);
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

        this.socket.on('userStoppedTyping', (data) => {
            this.hideTypingIndicator(data);
        });

        this.socket.on('messageReaction', (data) => {
            this.updateMessageReaction(data);
        });

        this.socket.on('disconnect', () => {
            console.log('Disconnected from server');
            this.showNotification('انقطع الاتصال', 'error');
        });

        this.socket.on('error', (error) => {
            console.error('Socket error:', error);
            this.showNotification(error.message || 'حدث خطأ', 'error');
        });
    }

    initializeUI() {
        this.createChatInterface();
        this.loadTheme();
        this.setupEventListeners();
    }

    createChatInterface() {
        // Remove existing chat container if any
        const existingContainer = document.querySelector('.group-chat-container');
        if (existingContainer) {
            existingContainer.remove();
        }

        const chatContainer = document.createElement('div');
        chatContainer.className = 'group-chat-container';
        chatContainer.style.display = 'block'; // Make sure it's visible
        chatContainer.innerHTML = `
            <div class="chat-header">
                <h1>
                    <i class="fas fa-comments"></i>
                    نظام المحادثة الجماعية
                </h1>
                <div class="header-actions">
                    <button class="btn" id="theme-toggle" title="تغيير المظهر">
                        <i class="fas fa-moon"></i>
                    </button>
                    <button class="btn" id="interaction-checker-btn" title="اختبار النظام">
                        <i class="fas fa-check-circle"></i>
                    </button>
                    <button class="btn" onclick="groupChatInstance.close()" title="إغلاق">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
            
            <div class="chat-main">
                <div class="chat-sidebar">
                    <div class="sidebar-section">
                        <h3>الغرف</h3>
                        <div class="room-list" id="room-list">
                            <div class="loading">جاري التحميل...</div>
                        </div>
                    </div>
                    <div class="sidebar-section">
                        <h3>المستخدمون</h3>
                        <div class="user-list" id="user-list">
                            <div class="user-info" id="current-user-info">
                                <div class="loading">جاري التحميل...</div>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="chat-area">
                    <div class="messages-container" id="messages-container">
                        <div class="welcome-message">
                            <h2>مرحباً بك في نظام المحادثة الجماعية! 👋</h2>
                            <p>يمكنك الآن التحدث مع المستخدمين الآخرين، مشاركة الملفات، وإرسال الرسائل الصوتية.</p>
                        </div>
                    </div>
                    
                    <div class="typing-indicator-container" id="typing-indicator-container">
                        <!-- Typing indicators will appear here -->
                    </div>
                    
                    <div class="chat-input-area">
                        <div class="input-container">
                            <textarea 
                                id="message-input" 
                                class="chat-textarea" 
                                placeholder="اكتب رسالتك هنا... (اضغط Enter للإرسال)"
                                rows="1"
                            ></textarea>
                            <div class="input-actions">
                                <button class="input-btn secondary" id="file-btn" title="رفع ملف">
                                    <i class="fas fa-paperclip"></i>
                                </button>
                                <button class="input-btn secondary" id="voice-btn" title="رسالة صوتية">
                                    <i class="fas fa-microphone"></i>
                                </button>
                                <button class="input-btn primary" id="send-btn" title="إرسال">
                                    <i class="fas fa-paper-plane"></i>
                                </button>
                            </div>
                        </div>
                        <input type="file" id="file-input" style="display: none;" multiple accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt,.zip,.rar">
                    </div>
                </div>
            </div>
            
            <button class="fast-messenger" id="fast-messenger" title="رسالة سريعة">
                <i class="fas fa-bolt"></i>
            </button>
        `;

        document.body.appendChild(chatContainer);
        console.log('Chat interface created');
    }

    setupEventListeners() {
        console.log('Setting up event listeners');

        // Message input
        const messageInput = document.getElementById('message-input');
        if (messageInput) {
            messageInput.addEventListener('input', (e) => {
                this.handleTyping(e.target.value.length > 0);
                this.autoResizeTextarea(e.target);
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

        // File upload button
        const fileBtn = document.getElementById('file-btn');
        if (fileBtn) {
            fileBtn.addEventListener('click', () => {
                document.getElementById('file-input').click();
            });
        }

        // File input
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

    autoResizeTextarea(textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
    }

    renderRooms() {
        const roomList = document.getElementById('room-list');
        if (!roomList) return;

        if (Object.keys(this.rooms).length === 0) {
            roomList.innerHTML = '<div class="no-rooms">لا توجد غرف متاحة</div>';
            return;
        }

        roomList.innerHTML = Object.values(this.rooms).map(room => `
            <div class="room-item ${room.id === this.currentRoom ? 'active' : ''}" data-room-id="${room.id}">
                <div class="room-icon">
                    <i class="fas fa-hashtag"></i>
                </div>
                <div class="room-info">
                    <div class="room-name">${room.name}</div>
                    <div class="room-description">${room.description}</div>
                    <div class="room-stats">
                        <span class="user-count"><i class="fas fa-users"></i> ${room.userCount}</span>
                        <span class="message-count"><i class="fas fa-comments"></i> ${room.messageCount}</span>
                    </div>
                </div>
            </div>
        `).join('');

        console.log('Rooms rendered:', Object.keys(this.rooms).length);
    }

    updateUserInfo() {
        const userInfoContainer = document.getElementById('current-user-info');
        if (!userInfoContainer || !this.currentUser) return;

        userInfoContainer.innerHTML = `
            <div class="user-profile">
                <img src="${this.currentUser.avatar}" alt="${this.currentUser.displayName}" class="user-avatar">
                <div class="user-details">
                    <div class="user-name">${this.currentUser.displayName}</div>
                    <div class="user-id">ID: ${this.currentUser.userId}</div>
                    <div class="user-status online">متصل</div>
                </div>
            </div>
        `;

        console.log('User info updated:', this.currentUser);
    }

    renderMessages() {
        const container = document.getElementById('messages-container');
        if (!container) return;

        if (this.messages.length === 0) {
            container.innerHTML = `
                <div class="welcome-message">
                    <h2>مرحباً بك في غرفة ${this.rooms[this.currentRoom]?.name || 'المحادثة'}! 👋</h2>
                    <p>ابدأ محادثة جديدة أو انتظر رسائل من المستخدمين الآخرين.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.messages.map(message => this.createMessageHTML(message)).join('');
        this.scrollToBottom();
        console.log('Messages rendered:', this.messages.length);
    }

    renderMessage(message) {
        const container = document.getElementById('messages-container');
        if (!container) return;

        // Remove welcome message if it exists
        const welcomeMessage = container.querySelector('.welcome-message');
        if (welcomeMessage) {
            welcomeMessage.remove();
        }

        const messageElement = document.createElement('div');
        messageElement.innerHTML = this.createMessageHTML(message);
        container.appendChild(messageElement.firstElementChild);
        this.scrollToBottom();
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
                if (message.fileType && message.fileType.startsWith('image/')) {
                    contentHTML = `
                        <div class="message-text">${this.escapeHTML(message.content)}</div>
                        <div class="message-image-container">
                            <img src="${message.fileUrl}" alt="صورة" class="message-image" onclick="groupChatInstance.openImageModal('${message.fileUrl}')">
                        </div>
                    `;
                } else {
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
                            <button class="file-download" onclick="groupChatInstance.downloadFile('${message.fileUrl}', '${message.content}')" title="تحميل">
                                <i class="fas fa-download"></i>
                            </button>
                        </div>
                    `;
                }
                break;
            case 'voice':
                contentHTML = `
                    <div class="message-text">${this.escapeHTML(message.content)}</div>
                    <div class="voice-message">
                        <div class="voice-controls">
                            <button class="voice-play" onclick="groupChatInstance.playVoiceMessage('${message.voiceUrl}')" title="تشغيل">
                                <i class="fas fa-play"></i>
                            </button>
                            <div class="voice-waveform">
                                <div class="waveform-bar"></div>
                                <div class="waveform-bar"></div>
                                <div class="waveform-bar"></div>
                                <div class="waveform-bar"></div>
                                <div class="waveform-bar"></div>
                            </div>
                            <span class="voice-duration">${this.formatDuration(message.duration || 0)}</span>
                        </div>
                    </div>
                `;
                break;
        }

        const reactionsHTML = this.createReactionsHTML(message);

        return `
            <div class="${messageClass}" data-message-id="${message.id || message.messageId}">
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
        const messageId = message.id || message.messageId;
        
        if (!message.reactions || Object.keys(message.reactions).length === 0) {
            return `
                <div class="message-reactions">
                    <div class="reaction-btn" onclick="groupChatInstance.addReaction('${messageId}', '❤️')" title="إعجاب">❤️</div>
                    <div class="reaction-btn" onclick="groupChatInstance.addReaction('${messageId}', '👍')" title="موافق">👍</div>
                    <div class="reaction-btn" onclick="groupChatInstance.addReaction('${messageId}', '😂')" title="مضحك">😂</div>
                    <div class="reaction-btn" onclick="groupChatInstance.addReaction('${messageId}', '😮')" title="مفاجأة">😮</div>
                </div>
            `;
        }

        const reactions = Object.entries(message.reactions).map(([emoji, users]) => `
            <div class="reaction active" onclick="groupChatInstance.addReaction('${messageId}', '${emoji}')" title="${users.length} شخص">
                <span class="reaction-emoji">${emoji}</span>
                <span class="reaction-count">${users.length}</span>
            </div>
        `).join('');

        return `<div class="message-reactions">${reactions}</div>`;
    }

    sendMessage() {
        const input = document.getElementById('message-input');
        const content = input.value.trim();
        
        if (!content) {
            this.showNotification('لا يمكن إرسال رسالة فارغة', 'warning');
            return;
        }

        if (!this.socket || !this.socket.connected) {
            this.showNotification('غير متصل بالسيرفر', 'error');
            return;
        }

        console.log('Sending message:', content);
        this.socket.emit('sendMessage', { content, type: 'text' });
        
        input.value = '';
        input.style.height = 'auto';
        this.handleTyping(false);
    }

    handleTyping(isTyping) {
        if (this.isTyping !== isTyping) {
            this.isTyping = isTyping;
            if (this.socket && this.socket.connected) {
                this.socket.emit('typing', { isTyping });
            }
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
        if (!data.isTyping) return;
        
        const container = document.getElementById('typing-indicator-container');
        if (!container) return;

        const existingIndicator = container.querySelector(`[data-user-id="${data.userId}"]`);
        if (existingIndicator) return;

        const indicator = document.createElement('div');
        indicator.className = 'typing-indicator';
        indicator.setAttribute('data-user-id', data.userId);
        indicator.innerHTML = `
            <div class="typing-text">${data.userName || data.displayName} يكتب الآن...</div>
            <div class="typing-dots">
                <span></span>
                <span></span>
                <span></span>
            </div>
        `;
        
        container.appendChild(indicator);
        this.scrollToBottom();
    }

    hideTypingIndicator(data) {
        const container = document.getElementById('typing-indicator-container');
        if (!container) return;

        const indicator = container.querySelector(`[data-user-id="${data.userId}"]`);
        if (indicator) {
            indicator.remove();
        }
    }

    async handleFileUpload(event) {
        const files = event.target.files;
        if (!files.length) return;

        this.showNotification(`جاري رفع ${files.length} ملف...`, 'info');

        for (const file of files) {
            await this.uploadFile(file);
        }

        event.target.value = '';
    }

    async uploadFile(file) {
        const formData = new FormData();
        formData.append('file', file);

        try {
            console.log('Uploading file:', file.name);
            const response = await fetch('http://localhost:12000/upload', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();
            
            if (result.success) {
                console.log('File uploaded successfully:', result);
                this.socket.emit('uploadFile', {
                    fileName: result.fileName,
                    fileUrl: result.fileUrl,
                    fileType: result.fileType,
                    fileSize: result.fileSize
                });
                this.showNotification(`تم رفع الملف: ${result.fileName}`, 'success');
            } else {
                throw new Error(result.error || 'فشل رفع الملف');
            }
        } catch (error) {
            console.error('File upload error:', error);
            this.showNotification(`فشل في رفع الملف: ${file.name}`, 'error');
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

                console.log('Voice recording setup complete');
            })
            .catch(error => {
                console.error('Error accessing microphone:', error);
                this.showNotification('لا يمكن الوصول للميكروفون', 'error');
            });
    }

    startVoiceRecording() {
        if (!this.mediaRecorder) {
            this.showNotification('الميكروفون غير متاح', 'error');
            return;
        }

        this.isRecording = true;
        this.audioChunks = [];
        this.mediaRecorder.start();
        
        const voiceBtn = document.getElementById('voice-btn');
        voiceBtn.innerHTML = '<i class="fas fa-stop"></i>';
        voiceBtn.classList.add('recording');
        
        this.showNotification('جاري التسجيل... اتركه للتوقف', 'info');
        console.log('Voice recording started');
    }

    stopVoiceRecording() {
        if (!this.mediaRecorder || !this.isRecording) return;

        this.isRecording = false;
        this.mediaRecorder.stop();
        
        const voiceBtn = document.getElementById('voice-btn');
        voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
        voiceBtn.classList.remove('recording');
        
        console.log('Voice recording stopped');
    }

    async uploadVoiceMessage(audioBlob) {
        const formData = new FormData();
        formData.append('voice', audioBlob, 'voice-message.wav');
        formData.append('duration', '5'); // Default duration

        try {
            console.log('Uploading voice message');
            const response = await fetch('http://localhost:12000/upload-voice', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();
            
            if (result.success) {
                console.log('Voice uploaded successfully:', result);
                this.socket.emit('uploadVoice', {
                    voiceUrl: result.voiceUrl,
                    duration: result.duration || 5
                });
                this.showNotification('تم إرسال الرسالة الصوتية', 'success');
            } else {
                throw new Error(result.error || 'فشل رفع الرسالة الصوتية');
            }
        } catch (error) {
            console.error('Voice upload error:', error);
            this.showNotification('فشل في رفع الرسالة الصوتية', 'error');
        }
    }

    switchRoom(roomId) {
        if (roomId === this.currentRoom || !this.rooms[roomId]) return;

        console.log('Switching to room:', roomId);
        this.currentRoom = roomId;
        this.socket.emit('joinRoom', { roomId });
        
        // Update UI
        document.querySelectorAll('.room-item').forEach(item => {
            item.classList.remove('active');
        });
        const newRoomElement = document.querySelector(`[data-room-id="${roomId}"]`);
        if (newRoomElement) {
            newRoomElement.classList.add('active');
        }
        
        // Clear messages and show loading
        const container = document.getElementById('messages-container');
        container.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i> جاري تحميل الرسائل...</div>';
        
        this.showNotification(`انتقلت إلى غرفة ${this.rooms[roomId].name}`, 'info');
    }

    addReaction(messageId, reaction) {
        if (!this.socket || !this.socket.connected) {
            this.showNotification('غير متصل بالسيرفر', 'error');
            return;
        }

        console.log('Adding reaction:', messageId, reaction);
        this.socket.emit('addReaction', { messageId, reaction });
    }

    updateMessageReaction(data) {
        console.log('Updating reaction:', data);
        const messageElement = document.querySelector(`[data-message-id="${data.messageId}"]`);
        if (!messageElement) return;

        // Find the reaction element
        const reactionElements = messageElement.querySelectorAll('.reaction-btn, .reaction');
        reactionElements.forEach(element => {
            if (element.textContent.includes(data.reaction) || element.textContent.includes(data.emoji)) {
                element.classList.add('animated-reaction');
                setTimeout(() => {
                    element.classList.remove('animated-reaction');
                }, 600);
            }
        });

        this.showNotification(`تم إضافة تفاعل ${data.reaction}`, 'success');
    }

    setupNotifications() {
        if ('Notification' in window && Notification.permission !== 'granted') {
            Notification.requestPermission().then(permission => {
                console.log('Notification permission:', permission);
            });
        }
    }

    showNotification(message, type = 'info') {
        console.log('Notification:', message, type);

        // Browser notification
        if (Notification.permission === 'granted') {
            new Notification('نظام المحادثة', {
                body: message,
                icon: '/images/chat-icon.png',
                tag: 'chat-notification'
            });
        }

        // In-app notification
        const notification = document.createElement('div');
        notification.className = `chat-notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <div class="notification-icon">
                    <i class="fas ${this.getNotificationIcon(type)}"></i>
                </div>
                <div class="notification-text">
                    <div class="notification-title">${this.getNotificationTitle(type)}</div>
                    <div class="notification-message">${message}</div>
                </div>
                <button class="notification-close" onclick="this.parentElement.remove()" title="إغلاق">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;

        document.body.appendChild(notification);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }

    getNotificationIcon(type) {
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };
        return icons[type] || 'fa-bell';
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
        
        const content = message.content.length > 50 ? message.content.substring(0, 50) + '...' : message.content;
        this.showNotification(`رسالة جديدة من ${message.userName}: ${content}`);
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
        checker.className = 'interaction-checker-modal';
        checker.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3><i class="fas fa-check-circle"></i> فحص النظام</h3>
                    <button class="modal-close" onclick="this.parentElement.parentElement.parentElement.remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="checker-status" id="checker-status">
                    <div class="status-item">
                        <span class="status-name"><i class="fas fa-wifi"></i> الاتصال</span>
                        <div class="status-indicator" id="socket-status">
                            <i class="fas fa-spinner fa-spin"></i>
                        </div>
                    </div>
                    <div class="status-item">
                        <span class="status-name"><i class="fas fa-upload"></i> رفع الملفات</span>
                        <div class="status-indicator" id="file-status">
                            <i class="fas fa-spinner fa-spin"></i>
                        </div>
                    </div>
                    <div class="status-item">
                        <span class="status-name"><i class="fas fa-microphone"></i> التسجيل الصوتي</span>
                        <div class="status-indicator" id="voice-status">
                            <i class="fas fa-spinner fa-spin"></i>
                        </div>
                    </div>
                    <div class="status-item">
                        <span class="status-name"><i class="fas fa-bell"></i> الإشعارات</span>
                        <div class="status-indicator" id="notification-status">
                            <i class="fas fa-spinner fa-spin"></i>
                        </div>
                    </div>
                </div>
                <div class="modal-actions">
                    <button class="btn primary" onclick="this.parentElement.parentElement.parentElement.remove()">إغلاق</button>
                </div>
            </div>
        `;

        document.body.appendChild(checker);

        // Run checks
        await this.checkSocketConnection();
        await this.checkFileUpload();
        await this.checkVoiceRecording();
        await this.checkNotifications();
    }

    async checkSocketConnection() {
        const indicator = document.getElementById('socket-status');
        if (!indicator) return;

        if (this.socket && this.socket.connected) {
            indicator.innerHTML = '<i class="fas fa-check text-success"></i>';
            this.interactionChecker.socket = true;
        } else {
            indicator.innerHTML = '<i class="fas fa-times text-error"></i>';
        }
    }

    async checkFileUpload() {
        const indicator = document.getElementById('file-status');
        if (!indicator) return;

        try {
            const testFile = new File(['test'], 'test.txt', { type: 'text/plain' });
            const formData = new FormData();
            formData.append('file', testFile);
            
            const response = await fetch('http://localhost:12000/upload', { 
                method: 'POST', 
                body: formData 
            });
            
            if (response.ok) {
                indicator.innerHTML = '<i class="fas fa-check text-success"></i>';
                this.interactionChecker.fileUpload = true;
            } else {
                indicator.innerHTML = '<i class="fas fa-times text-error"></i>';
            }
        } catch (error) {
            indicator.innerHTML = '<i class="fas fa-times text-error"></i>';
        }
    }

    async checkVoiceRecording() {
        const indicator = document.getElementById('voice-status');
        if (!indicator) return;

        if (this.mediaRecorder) {
            indicator.innerHTML = '<i class="fas fa-check text-success"></i>';
            this.interactionChecker.voiceRecording = true;
        } else {
            indicator.innerHTML = '<i class="fas fa-times text-error"></i>';
        }
    }

    async checkNotifications() {
        const indicator = document.getElementById('notification-status');
        if (!indicator) return;

        if ('Notification' in window && Notification.permission === 'granted') {
            indicator.innerHTML = '<i class="fas fa-check text-success"></i>';
            this.interactionChecker.notifications = true;
        } else {
            indicator.innerHTML = '<i class="fas fa-times text-error"></i>';
        }
    }

    openFastMessenger() {
        const modal = document.createElement('div');
        modal.className = 'fast-messenger-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3><i class="fas fa-bolt"></i> رسالة سريعة</h3>
                    <button class="modal-close" onclick="this.parentElement.parentElement.parentElement.remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <textarea 
                        placeholder="اكتب رسالتك السريعة..." 
                        id="fast-message-input"
                        rows="4"
                    ></textarea>
                </div>
                <div class="modal-actions">
                    <button class="btn primary" onclick="groupChatInstance.sendQuickMessage(document.getElementById('fast-message-input').value)">
                        <i class="fas fa-paper-plane"></i> إرسال
                    </button>
                    <button class="btn secondary" onclick="this.parentElement.parentElement.parentElement.remove()">
                        إلغاء
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        
        // Focus on textarea
        setTimeout(() => {
            document.getElementById('fast-message-input').focus();
        }, 100);
    }

    sendQuickMessage(content) {
        if (content.trim()) {
            this.socket.emit('sendMessage', { content: content.trim(), type: 'text' });
            this.showNotification('تم إرسال الرسالة السريعة', 'success');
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
        
        this.showNotification(`جاري تحميل: ${filename}`, 'info');
    }

    openImageModal(imageUrl) {
        const modal = document.createElement('div');
        modal.className = 'image-modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3><i class="fas fa-image"></i> عرض الصورة</h3>
                    <button class="modal-close" onclick="this.parentElement.parentElement.parentElement.remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <img src="${imageUrl}" alt="صورة" class="modal-image">
                </div>
                <div class="modal-actions">
                    <button class="btn primary" onclick="groupChatInstance.downloadFile('${imageUrl}', 'image.jpg')">
                        <i class="fas fa-download"></i> تحميل
                    </button>
                    <button class="btn secondary" onclick="this.parentElement.parentElement.parentElement.remove()">
                        إغلاق
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }

    playVoiceMessage(voiceUrl) {
        const audio = new Audio(voiceUrl);
        audio.play().then(() => {
            this.showNotification('جاري تشغيل الرسالة الصوتية', 'info');
        }).catch(error => {
            console.error('Error playing audio:', error);
            this.showNotification('فشل في تشغيل الرسالة الصوتية', 'error');
        });
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('chat-theme', newTheme);
        
        const icon = document.querySelector('#theme-toggle i');
        if (icon) {
            icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        }
        
        this.showNotification(`تم التبديل إلى المظهر ${newTheme === 'dark' ? 'الليلي' : 'النهاري'}`, 'success');
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('chat-theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        
        const icon = document.querySelector('#theme-toggle i');
        if (icon) {
            icon.className = savedTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        }
    }

    scrollToBottom() {
        const container = document.getElementById('messages-container');
        if (container) {
            setTimeout(() => {
                container.scrollTop = container.scrollHeight;
            }, 50);
        }
    }

    escapeHTML(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    getFileIcon(mimeType) {
        if (!mimeType) return 'fa-file';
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

    renderUserJoined(user) {
        // Add user to online list if needed
        console.log('User joined:', user);
    }

    renderUserLeft(user) {
        // Remove user from online list if needed
        console.log('User left:', user);
    }

    close() {
        if (this.socket) {
            this.socket.disconnect();
        }
        const container = document.querySelector('.group-chat-container');
        if (container) {
            container.remove();
        }
        console.log('Chat system closed');
    }
}

// Global instance
let groupChatInstance = null;

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing chat system');
    
    // Add Font Awesome for icons
    if (!document.querySelector('link[href*="font-awesome"]')) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css';
        document.head.appendChild(link);
    }
});

// Export for global access
window.GroupChatSystem = GroupChatSystem; 