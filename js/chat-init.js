/**
 * Chat System Initialization
 * This file handles the initialization of the group chat system
 */

let groupChatInstance = null;

// Initialize chat when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('Initializing chat system...');
    
    // Find the chat button
    const chatBtn = document.getElementById('open-chat-btn');
    if (chatBtn) {
        chatBtn.addEventListener('click', function() {
            console.log('Chat button clicked');
            
            if (!groupChatInstance) {
                console.log('Creating new GroupChatSystem instance');
                
                // Make sure GroupChatSystem is available
                if (typeof GroupChatSystem === 'undefined') {
                    console.error('GroupChatSystem not found! Make sure group-chat-fixed.js is loaded.');
                    alert('خطأ: نظام المحادثة غير محمل بشكل صحيح');
                    return;
                }
                
                // Create new instance
                groupChatInstance = new GroupChatSystem();
                
                // Reset chat badge
                updateChatBadge(0);
                
                console.log('GroupChatSystem instance created successfully');
            } else {
                console.log('Toggling existing chat instance');
                // Toggle visibility of existing chat
                const chatContainer = document.querySelector('.group-chat-container');
                if (chatContainer) {
                    chatContainer.style.display = chatContainer.style.display === 'none' ? 'block' : 'none';
                }
            }
        });
    } else {
        console.error('Chat button not found!');
    }
    
    // Listen for chat notifications
    document.addEventListener('chatNotification', function(e) {
        updateChatBadge(e.detail.count);
        
        // Add glow effect to chat button
        if (chatBtn) {
            chatBtn.classList.add('has-notifications');
        }
    });
    
    // Listen for chat opened event
    document.addEventListener('chatOpened', function() {
        updateChatBadge(0);
        
        // Remove glow effect
        if (chatBtn) {
            chatBtn.classList.remove('has-notifications');
        }
    });
});

// Function to update chat badge
function updateChatBadge(count) {
    const badge = document.querySelector('.chat-badge');
    if (badge) {
        if (count > 0) {
            badge.textContent = count > 99 ? '99+' : count;
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
    }
}

// Test function to verify chat system
function testChatSystem() {
    console.log('Testing chat system...');
    
    if (typeof GroupChatSystem === 'undefined') {
        console.error('❌ GroupChatSystem class not found');
        return false;
    }
    
    if (!document.getElementById('open-chat-btn')) {
        console.error('❌ Chat button not found');
        return false;
    }
    
    console.log('✅ Chat system components are ready');
    return true;
}

// Run test after a short delay
setTimeout(testChatSystem, 1000);

// Export for global access
window.groupChatInstance = groupChatInstance;
window.testChatSystem = testChatSystem; 