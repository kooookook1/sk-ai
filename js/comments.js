// Comments System for ZERO - Hacking & Programming Hub

document.addEventListener('DOMContentLoaded', function() {
    // Initialize comment system
    initializeComments();
    
    // Add event listeners for comment actions
    addCommentEventListeners();
});

// Function to initialize comments system
function initializeComments() {
    // Get all reply buttons
    const replyButtons = document.querySelectorAll('.comment-reply-btn');
    
    // Add event listeners to reply buttons
    replyButtons.forEach(button => {
        button.addEventListener('click', function() {
            const commentElement = this.closest('.comment');
            createReplyForm(commentElement);
        });
    });
    
    // Initialize comment form submission
    const commentForm = document.querySelector('.comment-form');
    if (commentForm) {
        commentForm.addEventListener('submit', function(e) {
            e.preventDefault();
            submitComment(this);
        });
    }
}

// Function to create a reply form
function createReplyForm(commentElement) {
    // Remove any existing reply forms
    const existingForms = document.querySelectorAll('.reply-form-container');
    existingForms.forEach(form => form.remove());
    
    // Create reply form container
    const replyFormContainer = document.createElement('div');
    replyFormContainer.className = 'reply-form-container';
    
    // Create form HTML
    replyFormContainer.innerHTML = `
        <form class="reply-form comment-form">
            <div class="form-group">
                <input type="text" placeholder="Your Name" required>
            </div>
            <div class="form-group">
                <textarea placeholder="Your Reply" required></textarea>
            </div>
            <div class="form-actions">
                <button type="submit" class="btn primary-btn">Post Reply</button>
                <button type="button" class="btn cancel-btn">Cancel</button>
            </div>
        </form>
    `;
    
    // Add form after comment content
    const commentContent = commentElement.querySelector('.comment-content');
    commentContent.appendChild(replyFormContainer);
    
    // Add animation class
    setTimeout(() => {
        replyFormContainer.classList.add('show');
    }, 10);
    
    // Focus on textarea
    const textarea = replyFormContainer.querySelector('textarea');
    textarea.focus();
    
    // Add event listeners
    const cancelBtn = replyFormContainer.querySelector('.cancel-btn');
    cancelBtn.addEventListener('click', function() {
        replyFormContainer.classList.remove('show');
        setTimeout(() => {
            replyFormContainer.remove();
        }, 300);
    });
    
    // Handle form submission
    const replyForm = replyFormContainer.querySelector('form');
    replyForm.addEventListener('submit', function(e) {
        e.preventDefault();
        submitReply(this, commentElement);
    });
}

// Function to submit a new comment
function submitComment(form) {
    // Get form data
    const nameInput = form.querySelector('input[type="text"]');
    const emailInput = form.querySelector('input[type="email"]');
    const commentTextarea = form.querySelector('textarea');
    
    // Validate form
    if (!nameInput.value || !emailInput.value || !commentTextarea.value) {
        showNotification('Please fill in all fields', 'error');
        return;
    }
    
    // Create new comment element
    const newComment = document.createElement('div');
    newComment.className = 'comment new-comment';
    
    // Set comment HTML
    newComment.innerHTML = `
        <div class="comment-avatar">
            <img src="https://via.placeholder.com/50" alt="User Avatar">
        </div>
        <div class="comment-content">
            <div class="comment-header">
                <h4 class="comment-author">${nameInput.value}</h4>
                <span class="comment-date">Just now</span>
            </div>
            <p class="comment-text">${commentTextarea.value}</p>
            <div class="comment-actions">
                <button class="comment-reply-btn">Reply</button>
            </div>
        </div>
    `;
    
    // Add comment to comments container
    const commentsContainer = document.querySelector('.comments-container');
    commentsContainer.appendChild(newComment);
    
    // Scroll to new comment
    newComment.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    // Reset form
    form.reset();
    
    // Add event listener to new reply button
    const replyButton = newComment.querySelector('.comment-reply-btn');
    replyButton.addEventListener('click', function() {
        createReplyForm(newComment);
    });
    
    // Show success notification
    showNotification('Comment posted successfully!', 'success');
}

// Function to submit a reply
function submitReply(form, parentComment) {
    // Get form data
    const nameInput = form.querySelector('input[type="text"]');
    const replyTextarea = form.querySelector('textarea');
    
    // Validate form
    if (!nameInput.value || !replyTextarea.value) {
        showNotification('Please fill in all fields', 'error');
        return;
    }
    
    // Check if nested comments container exists, create if not
    let nestedComments = parentComment.querySelector('.nested-comments');
    if (!nestedComments) {
        nestedComments = document.createElement('div');
        nestedComments.className = 'nested-comments';
        parentComment.appendChild(nestedComments);
    }
    
    // Create new reply element
    const newReply = document.createElement('div');
    newReply.className = 'comment new-comment';
    
    // Set reply HTML
    newReply.innerHTML = `
        <div class="comment-avatar">
            <img src="https://via.placeholder.com/50" alt="User Avatar">
        </div>
        <div class="comment-content">
            <div class="comment-header">
                <h4 class="comment-author">${nameInput.value}</h4>
                <span class="comment-date">Just now</span>
            </div>
            <p class="comment-text">${replyTextarea.value}</p>
            <div class="comment-actions">
                <button class="comment-reply-btn">Reply</button>
            </div>
        </div>
    `;
    
    // Add reply to nested comments
    nestedComments.appendChild(newReply);
    
    // Remove reply form
    const replyFormContainer = parentComment.querySelector('.reply-form-container');
    replyFormContainer.classList.remove('show');
    setTimeout(() => {
        replyFormContainer.remove();
    }, 300);
    
    // Scroll to new reply
    newReply.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    // Add event listener to new reply button
    const replyButton = newReply.querySelector('.comment-reply-btn');
    replyButton.addEventListener('click', function() {
        createReplyForm(newReply);
    });
    
    // Show success notification
    showNotification('Reply posted successfully!', 'success');
}

// Function to add event listeners for comment actions
function addCommentEventListeners() {
    // Add event listener for comment form submission
    const commentForm = document.querySelector('.comment-form');
    if (commentForm) {
        commentForm.addEventListener('submit', function(e) {
            e.preventDefault();
            submitComment(this);
        });
    }
}

// Function to show notification
function showNotification(message, type = 'info') {
    // Create notification element if it doesn't exist
    let notification = document.querySelector('.notification');
    if (!notification) {
        notification = document.createElement('div');
        notification.className = 'notification';
        document.body.appendChild(notification);
    }
    
    // Set notification content and type
    notification.textContent = message;
    notification.className = `notification ${type}`;
    
    // Show notification
    notification.classList.add('show');
    
    // Hide notification after 3 seconds
    setTimeout(() => {
        notification.classList.remove('show');
    }, 3000);
}

// Export functions for use in other scripts
window.ZERO_Comments = {
    addComment: submitComment,
    addReply: submitReply,
    showNotification: showNotification
};