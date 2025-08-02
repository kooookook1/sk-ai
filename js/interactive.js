// Interactive Features for ZERO - Hacking & Programming Hub

document.addEventListener('DOMContentLoaded', function() {
    // Initialize all interactive features
    initializeInteractiveFeatures();
    
    // Make all buttons functional
    makeAllButtonsFunctional();
    
    // Add language direction support
    setupLanguageDirection();
    
    // Add scroll animations
    addScrollAnimations();
});

// Function to initialize all interactive features
function initializeInteractiveFeatures() {
    // Add hover effects to cards
    addCardHoverEffects();
    
    // Initialize newsletter form
    initializeNewsletterForm();
    
    // Add interactive header effects
    addHeaderInteractivity();
    
    // Add tool card interactivity
    addToolCardInteractivity();
    
    // Add article card interactivity
    addArticleCardInteractivity();
}

// Function to add hover effects to cards
function addCardHoverEffects() {
    const cards = document.querySelectorAll('.category-card, .tool-card, .article-card');
    
    cards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            // Add particle effect on hover
            createParticleEffect(this);
        });
    });
}

// Function to create particle effect
function createParticleEffect(element) {
    // Create 10 particles
    for (let i = 0; i < 10; i++) {
        const particle = document.createElement('span');
        particle.className = 'particle';
        
        // Random position within the element
        const x = Math.random() * 100;
        const y = Math.random() * 100;
        
        // Random size
        const size = Math.random() * 5 + 2;
        
        // Set styles
        particle.style.left = `${x}%`;
        particle.style.top = `${y}%`;
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        
        // Random color based on theme
        const colors = ['var(--primary-color)', 'var(--secondary-color)', 'var(--accent-color)'];
        particle.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        
        // Add to element
        element.appendChild(particle);
        
        // Animate and remove
        setTimeout(() => {
            particle.remove();
        }, 1000);
    }
}

// Function to initialize newsletter form
function initializeNewsletterForm() {
    const newsletterForm = document.querySelector('.newsletter-form');
    
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const emailInput = this.querySelector('input[type="email"]');
            const email = emailInput.value;
            
            if (email) {
                // Show success message
                showNotification('تم الاشتراك بنجاح! شكراً لانضمامك إلى مجتمعنا.', 'success');
                
                // Clear form
                this.reset();
            } else {
                // Show error message
                showNotification('يرجى إدخال عنوان بريد إلكتروني صالح.', 'error');
            }
        });
    }
}

// Function to add header interactivity
function addHeaderInteractivity() {
    const header = document.querySelector('header');
    const logo = document.querySelector('.logo');
    
    // Add scroll effect to header
    window.addEventListener('scroll', function() {
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    });
    
    // Add logo click effect
    if (logo) {
        logo.addEventListener('click', function() {
            // Add matrix effect on logo click
            createMatrixBurst();
        });
    }
}

// Function to create matrix burst effect
function createMatrixBurst() {
    const burst = document.createElement('div');
    burst.className = 'matrix-burst';
    document.body.appendChild(burst);
    
    // Create matrix characters
    for (let i = 0; i < 50; i++) {
        const char = document.createElement('span');
        char.className = 'matrix-char';
        
        // Random position
        const x = Math.random() * window.innerWidth;
        const y = Math.random() * window.innerHeight;
        
        // Random character
        const chars = '01アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン';
        char.textContent = chars.charAt(Math.floor(Math.random() * chars.length));
        
        // Set styles
        char.style.left = `${x}px`;
        char.style.top = `${y}px`;
        char.style.animationDuration = `${Math.random() * 2 + 1}s`;
        
        burst.appendChild(char);
    }
    
    // Remove after animation
    setTimeout(() => {
        burst.remove();
    }, 3000);
}

// Function to add tool card interactivity
function addToolCardInteractivity() {
    const toolCards = document.querySelectorAll('.tool-card');
    
    toolCards.forEach(card => {
        card.addEventListener('click', function() {
            // Add active class to clicked card
            toolCards.forEach(c => c.classList.remove('active'));
            this.classList.add('active');
            
            // Show tool details
            const toolName = this.querySelector('h3').textContent;
            showNotification(`تم اختيار أداة: ${toolName}`, 'info');
        });
    });
}

// Function to add article card interactivity
function addArticleCardInteractivity() {
    const articleCards = document.querySelectorAll('.article-card');
    
    articleCards.forEach(card => {
        // Add read more hover effect
        const readMoreLink = card.querySelector('.read-more');
        if (readMoreLink) {
            readMoreLink.addEventListener('mouseenter', function() {
                this.classList.add('hover');
                
                // Add arrow animation
                const arrow = this.querySelector('i');
                if (arrow) {
                    arrow.classList.add('arrow-animate');
                }
            });
            
            readMoreLink.addEventListener('mouseleave', function() {
                this.classList.remove('hover');
                
                // Remove arrow animation
                const arrow = this.querySelector('i');
                if (arrow) {
                    arrow.classList.remove('arrow-animate');
                }
            });
        }
    });
}

// Function to make all buttons functional
function makeAllButtonsFunctional() {
    // Get all buttons
    const buttons = document.querySelectorAll('.btn');
    
    buttons.forEach(button => {
        // Add click effect
        button.addEventListener('click', function(e) {
            // If button is not a link or form submit, prevent default
            if (!this.closest('a') && !this.closest('form')) {
                e.preventDefault();
            }
            
            // Add ripple effect
            createRippleEffect(this, e);
            
            // If button has no href, show notification
            if (this.tagName === 'BUTTON' && !this.closest('form')) {
                const buttonText = this.textContent.trim();
                showNotification(`تم النقر على: ${buttonText}`, 'info');
            }
        });
    });
    
    // Make navigation links functional
    const navLinks = document.querySelectorAll('nav a');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            // If link doesn't point to an existing page, prevent default
            if (!this.getAttribute('href').includes('index.html')) {
                e.preventDefault();
                showNotification('هذه الصفحة قيد الإنشاء حالياً!', 'info');
            }
        });
    });
}

// Function to create ripple effect
function createRippleEffect(button, e) {
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    
    const rect = button.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    
    ripple.style.width = ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
    
    button.appendChild(ripple);
    
    setTimeout(() => {
        ripple.remove();
    }, 600);
}

// Function to setup language direction
function setupLanguageDirection() {
    const languageSelect = document.getElementById('language-select');
    
    if (languageSelect) {
        languageSelect.addEventListener('change', function() {
            const selectedLanguage = this.value;
            
            // Set RTL for Arabic languages
            if (selectedLanguage === 'ar' || selectedLanguage === 'iq') {
                document.documentElement.setAttribute('dir', 'rtl');
                document.body.classList.add('rtl');
            } else {
                document.documentElement.setAttribute('dir', 'ltr');
                document.body.classList.remove('rtl');
            }
            
            // Show language change notification
            const languageNames = {
                'en': 'English',
                'ar': 'العربية',
                'iq': 'العراقية'
            };
            
            showNotification(`تم تغيير اللغة إلى: ${languageNames[selectedLanguage]}`, 'success');
        });
        
        // Check for saved language preference and set direction
        const savedLanguage = localStorage.getItem('language');
        if (savedLanguage === 'ar' || savedLanguage === 'iq') {
            document.documentElement.setAttribute('dir', 'rtl');
            document.body.classList.add('rtl');
        }
    }
}

// Function to add scroll animations
function addScrollAnimations() {
    // Get all sections
    const sections = document.querySelectorAll('section');
    
    // Create intersection observer
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, { threshold: 0.1 });
    
    // Observe each section
    sections.forEach(section => {
        section.classList.add('scroll-animate');
        observer.observe(section);
    });
}

// Function to show notification (reusing from comments.js)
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
window.ZERO_Interactive = {
    addRippleEffect: createRippleEffect,
    addParticleEffect: createParticleEffect,
    showNotification: showNotification
};