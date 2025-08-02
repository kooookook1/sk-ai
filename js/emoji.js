// Emoji & Reactions System for ZERO - Hacking & Programming Hub

// Emoji data - predefined set of emojis for reactions
const emojiData = [
    { id: 'like', emoji: '👍', label: 'Like', count: 0 },
    { id: 'love', emoji: '❤️', label: 'Love', count: 0 },
    { id: 'wow', emoji: '😮', label: 'Wow', count: 0 },
    { id: 'haha', emoji: '😂', label: 'Haha', count: 0 },
    { id: 'sad', emoji: '😢', label: 'Sad', count: 0 },
    { id: 'angry', emoji: '😡', label: 'Angry', count: 0 },
    { id: 'fire', emoji: '🔥', label: 'Fire', count: 0 },
    { id: 'rocket', emoji: '🚀', label: 'Rocket', count: 0 },
    { id: 'lightbulb', emoji: '💡', label: 'Idea', count: 0 },
    { id: 'code', emoji: '💻', label: 'Code', count: 0 },
    { id: 'bug', emoji: '🐛', label: 'Bug', count: 0 },
    { id: 'shield', emoji: '🛡️', label: 'Security', count: 0 }
];

// Initialize emoji reactions for articles and tools
document.addEventListener('DOMContentLoaded', function() {
    // Create emoji reaction bars for all articles
    initializeEmojiReactions('.article-card', 'article');
    
    // Create emoji reaction bars for all tools
    initializeEmojiReactions('.tool-card', 'tool');
    
    // Add emoji picker to comments if comment section exists
    initializeEmojiPicker();
    
    // Add hover effects with emojis
    initializeHoverEffects();
});

// Function to initialize emoji reactions for elements
function initializeEmojiReactions(selector, type) {
    const elements = document.querySelectorAll(selector);
    
    elements.forEach((element, index) => {
        // Create reaction bar
        const reactionBar = document.createElement('div');
        reactionBar.className = 'emoji-reaction-bar';
        reactionBar.dataset.type = type;
        reactionBar.dataset.id = `${type}-${index}`;
        
        // Add a subset of emojis (first 6) to the reaction bar
        const relevantEmojis = type === 'article' ? emojiData.slice(0, 6) : emojiData.slice(6, 12);
        
        relevantEmojis.forEach(emojiItem => {
            const emojiButton = document.createElement('button');
            emojiButton.className = 'emoji-reaction-btn';
            emojiButton.dataset.emoji = emojiItem.id;
            emojiButton.innerHTML = `
                <span class="emoji">${emojiItem.emoji}</span>
                <span class="emoji-count">0</span>
            `;
            
            // Add tooltip with emoji label
            emojiButton.title = emojiItem.label;
            
            // Add click event for reaction
            emojiButton.addEventListener('click', function() {
                handleEmojiReaction(this, type, index, emojiItem.id);
            });
            
            reactionBar.appendChild(emojiButton);
        });
        
        // Add reaction bar to the element
        if (element.querySelector('.article-content') || element.querySelector('.tool-icon')) {
            const targetContainer = element.querySelector('.article-content') || element;
            targetContainer.appendChild(reactionBar);
        }
    });
}

// Function to handle emoji reactions
function handleEmojiReaction(button, type, elementIndex, emojiId) {
    // Get current count
    const countElement = button.querySelector('.emoji-count');
    let count = parseInt(countElement.textContent);
    
    // Toggle reaction (increment/decrement)
    const storageKey = `${type}-${elementIndex}-${emojiId}`;
    const hasReacted = localStorage.getItem(storageKey) === 'true';
    
    if (hasReacted) {
        // Remove reaction
        count--;
        localStorage.removeItem(storageKey);
        button.classList.remove('reacted');
    } else {
        // Add reaction
        count++;
        localStorage.setItem(storageKey, 'true');
        button.classList.add('reacted');
        
        // Add animation effect
        button.querySelector('.emoji').classList.add('emoji-pop');
        setTimeout(() => {
            button.querySelector('.emoji').classList.remove('emoji-pop');
        }, 500);
    }
    
    // Update count display
    countElement.textContent = count;
    
    // Show notification
    const emojiInfo = emojiData.find(e => e.id === emojiId);
    showEmojiNotification(emojiInfo.emoji, emojiInfo.label, hasReacted ? 'removed' : 'added');
}

// Function to show emoji notification
function showEmojiNotification(emoji, label, action) {
    // Create notification element if it doesn't exist
    let notification = document.querySelector('.emoji-notification');
    if (!notification) {
        notification = document.createElement('div');
        notification.className = 'emoji-notification';
        document.body.appendChild(notification);
    }
    
    // Set notification content
    notification.innerHTML = `
        <span class="emoji-large">${emoji}</span>
        <span class="notification-text">${label} reaction ${action}</span>
    `;
    
    // Show notification
    notification.classList.add('show');
    
    // Hide notification after 2 seconds
    setTimeout(() => {
        notification.classList.remove('show');
    }, 2000);
}

// Function to initialize emoji picker for comments
function initializeEmojiPicker() {
    const commentForms = document.querySelectorAll('.comment-form');
    
    commentForms.forEach(form => {
        // Create emoji picker button
        const emojiPickerBtn = document.createElement('button');
        emojiPickerBtn.type = 'button';
        emojiPickerBtn.className = 'emoji-picker-btn';
        emojiPickerBtn.innerHTML = '😊';
        emojiPickerBtn.title = 'Insert Emoji';
        
        // Create emoji picker panel
        const emojiPanel = document.createElement('div');
        emojiPanel.className = 'emoji-panel';
        
        // Add all emojis to the panel
        emojiData.forEach(emojiItem => {
            const emojiElement = document.createElement('span');
            emojiElement.className = 'emoji-item';
            emojiElement.textContent = emojiItem.emoji;
            emojiElement.title = emojiItem.label;
            
            // Add click event to insert emoji into comment
            emojiElement.addEventListener('click', function() {
                const textarea = form.querySelector('textarea');
                if (textarea) {
                    const cursorPos = textarea.selectionStart;
                    const textBefore = textarea.value.substring(0, cursorPos);
                    const textAfter = textarea.value.substring(cursorPos);
                    
                    textarea.value = textBefore + emojiItem.emoji + textAfter;
                    textarea.focus();
                    textarea.selectionStart = cursorPos + emojiItem.emoji.length;
                    textarea.selectionEnd = cursorPos + emojiItem.emoji.length;
                }
                
                // Hide panel after selection
                emojiPanel.classList.remove('show');
            });
            
            emojiPanel.appendChild(emojiElement);
        });
        
        // Toggle emoji panel on button click
        emojiPickerBtn.addEventListener('click', function() {
            emojiPanel.classList.toggle('show');
        });
        
        // Close panel when clicking outside
        document.addEventListener('click', function(e) {
            if (!emojiPickerBtn.contains(e.target) && !emojiPanel.contains(e.target)) {
                emojiPanel.classList.remove('show');
            }
        });
        
        // Add button and panel to form
        const textarea = form.querySelector('textarea');
        if (textarea) {
            const textareaContainer = textarea.parentElement;
            textareaContainer.style.position = 'relative';
            textareaContainer.appendChild(emojiPickerBtn);
            textareaContainer.appendChild(emojiPanel);
        }
    });
}

// Function to initialize hover effects with emojis
function initializeHoverEffects() {
    // Add hover effects to buttons
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(button => {
        button.addEventListener('mouseover', function() {
            // Create floating emoji effect
            const emoji = document.createElement('span');
            emoji.className = 'floating-emoji';
            
            // Select appropriate emoji based on button text
            let emojiChar = '🚀'; // Default
            
            if (button.textContent.toLowerCase().includes('hack')) {
                emojiChar = '🔓';
            } else if (button.textContent.toLowerCase().includes('program')) {
                emojiChar = '💻';
            } else if (button.textContent.toLowerCase().includes('secur')) {
                emojiChar = '🛡️';
            } else if (button.textContent.toLowerCase().includes('ai')) {
                emojiChar = '🤖';
            } else if (button.textContent.toLowerCase().includes('learn')) {
                emojiChar = '📚';
            } else if (button.textContent.toLowerCase().includes('subscribe')) {
                emojiChar = '📧';
            }
            
            emoji.textContent = emojiChar;
            
            // Position the emoji
            emoji.style.left = Math.random() * 100 + '%';
            
            // Add to button
            button.appendChild(emoji);
            
            // Remove after animation completes
            setTimeout(() => {
                emoji.remove();
            }, 1000);
        });
    });
}

// Export functions for use in other scripts
window.ZERO_Emoji = {
    addEmojiReaction: initializeEmojiReactions,
    showEmojiNotification: showEmojiNotification
};