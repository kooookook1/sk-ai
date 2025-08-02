// Wait for the DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    // Loading screen animation
    const loadingScreen = document.getElementById('loading-screen');
    const mainContent = document.getElementById('main-content');
    const loadingPercentage = document.querySelector('.loading-percentage');
    const loadingText = document.querySelector('.loading-text');
    
    // Simulate loading progress
    let progress = 0;
    const loadingInterval = setInterval(() => {
        progress += Math.floor(Math.random() * 5) + 1;
        if (progress > 100) progress = 100;
        
        loadingPercentage.textContent = `${progress}%`;
        
        // Update loading text based on progress
        if (progress < 30) {
            loadingText.textContent = translations[currentLanguage].loading.initializing;
        } else if (progress < 60) {
            loadingText.textContent = "Loading Resources...";
        } else if (progress < 90) {
            loadingText.textContent = translations[currentLanguage].loading.connection;
        } else {
            loadingText.textContent = translations[currentLanguage].loading.granted;
        }
        
        if (progress === 100) {
            clearInterval(loadingInterval);
            loadingScreen.style.opacity = '0';
            setTimeout(() => {
                loadingScreen.style.display = 'none';
                mainContent.style.display = 'block';
                
                // Trigger entrance animations for main content
                animateMainContent();
                
                // Initialize Matrix rain effect
                initMatrixRain();
            }, 1000);
        }
    }, 100);
    
    // Theme toggle functionality
    const themeSwitch = document.getElementById('theme-switch');
    themeSwitch.addEventListener('change', function() {
        if (this.checked) {
            document.body.classList.remove('light-mode');
            document.body.classList.add('dark-mode');
            localStorage.setItem('theme', 'dark');
        } else {
            document.body.classList.remove('dark-mode');
            document.body.classList.add('light-mode');
            localStorage.setItem('theme', 'light');
        }
    });
    
    // Check for saved theme preference
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
        themeSwitch.checked = false;
        document.body.classList.remove('dark-mode');
        document.body.classList.add('light-mode');
    }
    
    // Language selector functionality
    const languageSelect = document.getElementById('language-select');
    languageSelect.addEventListener('change', function() {
        const selectedLanguage = this.value;
        localStorage.setItem('language', selectedLanguage);
        
        // Apply the selected language
        currentLanguage = selectedLanguage;
        applyTranslations();
        
        // Show notification about language change
        const languageNames = {
            'en': 'English',
            'ar': 'العربية',
            'iq': 'العراقية'
        };
        
        showNotification(translations[currentLanguage].notifications.languageChanged, 'success');
        
        // Set the appropriate direction for the page based on language
        if (selectedLanguage === 'ar' || selectedLanguage === 'iq') {
            document.documentElement.setAttribute('dir', 'rtl');
            document.body.classList.add('rtl');
        } else {
            document.documentElement.setAttribute('dir', 'ltr');
            document.body.classList.remove('rtl');
        }
    });
    
    // Check for saved language preference and apply it
    let currentLanguage = 'en';
    const savedLanguage = localStorage.getItem('language');
    if (savedLanguage) {
        currentLanguage = savedLanguage;
        languageSelect.value = savedLanguage;
        
        // Set the appropriate direction for the page based on language
        if (savedLanguage === 'ar' || savedLanguage === 'iq') {
            document.documentElement.setAttribute('dir', 'rtl');
            document.body.classList.add('rtl');
        }
    }
    
    // Apply translations based on the current language
    applyTranslations();
});

// ===== GROUP CHAT INTEGRATION =====
let groupChatInstance = null;

// Initialize group chat when page loads
document.addEventListener('DOMContentLoaded', function() {
    // Add chat button functionality
    const chatBtn = document.getElementById('open-chat-btn');
    if (chatBtn) {
        chatBtn.addEventListener('click', function() {
            if (!groupChatInstance) {
                // Load chat CSS if not already loaded
                if (!document.querySelector('link[href*="group-chat.css"]')) {
                    const chatCSS = document.createElement('link');
                    chatCSS.rel = 'stylesheet';
                    chatCSS.href = 'css/group-chat.css';
                    document.head.appendChild(chatCSS);
                }
                
                // Load chat JavaScript
                const chatScript = document.createElement('script');
                chatScript.src = 'js/group-chat.js';
                chatScript.onload = function() {
                    // Initialize chat system
                    groupChatInstance = new GroupChatSystem();
                    updateChatBadge(0);
                };
                document.head.appendChild(chatScript);
            } else {
                // Toggle chat visibility
                const chatContainer = document.querySelector('.group-chat-container');
                if (chatContainer) {
                    chatContainer.style.display = chatContainer.style.display === 'none' ? 'flex' : 'none';
                }
            }
        });
    }
    
    // Update chat badge with notification count
    function updateChatBadge(count) {
        const badge = document.querySelector('.chat-badge');
        if (badge) {
            badge.textContent = count;
            badge.style.display = count > 0 ? 'flex' : 'none';
            
            const chatBtn = document.getElementById('open-chat-btn');
            if (chatBtn) {
                if (count > 0) {
                    chatBtn.classList.add('has-notifications');
                } else {
                    chatBtn.classList.remove('has-notifications');
                }
            }
        }
    }
    
    // Listen for chat notifications
    window.addEventListener('chatNotification', function(e) {
        const currentCount = parseInt(document.querySelector('.chat-badge').textContent || '0');
        updateChatBadge(currentCount + 1);
    });
    
    // Listen for chat opened
    window.addEventListener('chatOpened', function(e) {
        updateChatBadge(0);
    });
});

// Translations data
const translations = {
    en: {
        pageTitle: "ZERO - The Ultimate Hacker Resource",
        loading: {
            initializing: "Initializing System..."
        },
        header: {
            home: "Home",
            programming: "Programming",
            hackingTools: "Hacking Tools",
            cybersecurity: "Cybersecurity",
            ai: "AI & ML",
            tutorials: "Tutorials",
            contact: "Contact",
            chat: "Chat"
        },
        hero: {
            welcome: "WELCOME TO THE DIGITAL UNDERGROUND",
            subtitle: "Your ultimate resource for hacking, programming, and cybersecurity knowledge.",
            getStarted: "Get Started",
            explore: "Explore Tools"
        },
        categories: {
            title: "CATEGORIES",
            programming: {
                title: "Programming Languages",
                description: "Master the code that powers the digital world."
            },
            hacking: {
                title: "Hacking Tools",
                description: "Powerful utilities for security testing and penetration."
            },
            cybersecurity: {
                title: "Cybersecurity",
                description: "Protect systems and data from digital threats."
            },
            ai: {
                title: "AI & Machine Learning",
                description: "The cutting edge of computational intelligence."
            }
        },
        buttons: {
            readMore: "Read More",
            viewAll: "View All",
            download: "Download",
            learnMore: "Learn More",
            explore: "Explore"
        },
        tools: {
            title: "FEATURED TOOLS",
            subtitle: "Discover powerful utilities for your security arsenal",
            view: "View Tool"
        },
        newsletter: {
            title: "JOIN OUR NEWSLETTER",
            description: "Stay updated with the latest tools, tutorials, and cybersecurity news.",
            subscribe: "Subscribe",
            emailPlaceholder: "Your email address"
        },
        comments: {
            title: "COMMUNITY COMMENTS",
            leaveComment: "Leave a comment",
            yourName: "Your Name",
            yourEmail: "Your Email",
            yourComment: "Your Comment",
            submit: "Submit",
            loadMore: "Load More"
        },
        footer: {
            resource: "The ultimate resource for hackers and programmers",
            navigation: "Navigation",
            resources: "Resources",
            contact: "Contact",
            copyright: "© 2025 ZERO. All Rights Reserved. The content on this website is for educational purposes only."
        },
        notifications: {
            languageChanged: "Language changed successfully!",
            themeChanged: "Theme changed successfully!",
            commentAdded: "Comment added successfully!",
            subscribed: "Subscribed to newsletter!"
        },
        disclaimer: {
            title: "IMPORTANT DISCLAIMER",
            content: "All tools and information provided on this website are for educational purposes only. The use of these tools for unauthorized access to computer systems is illegal and punishable by law. Always obtain proper authorization before testing security measures. We are not responsible for any misuse of the information provided."
        },
        chat: {
            title: "HACKER COMMUNITY CHAT",
            description: "Join the hacker community and discuss topics in real-time. Share knowledge, ask questions, and connect with like-minded individuals.",
            start: "Start Chatting",
            rules: "Chat Rules",
            globalChat: "Global Chat",
            welcome: "Welcome to ZERO Chat!",
            startConversation: "Be the first to start a conversation. Messages will appear here.",
            typePlaceholder: "Type your message...",
            rulesTitle: "CHAT RULES & GUIDELINES",
            rule1Title: "Respect Other Users",
            rule1Description: "Be respectful to other users. Harassment, hate speech, and personal attacks will not be tolerated.",
            rule2Title: "No Illegal Activities",
            rule2Description: "Do not discuss illegal activities or share illegal content. This platform is for educational purposes only.",
            rule3Title: "Protect Your Privacy",
            rule3Description: "Do not share personal information in the chat. Your chat ID is randomly generated for your privacy.",
            rule4Title: "No Spamming",
            rule4Description: "Avoid spamming the chat with repeated messages, excessive emojis, or irrelevant content.",
            rule5Title: "English and Arabic Languages",
            rule5Description: "Please use either English or Arabic in the chat for better communication with all users."
        },
        terminal: {
            title: "Terminal",
            welcomeMessage: "Welcome to ZERO OS v1.0",
            helpMessage: "Type 'help' to see available commands.",
            availableCommands: "Available Commands",
            commandNotFound: "Command not found. Type 'help' for available commands.",
            enterCommand: "Enter command..."
        }
    },
    ar: {
        pageTitle: "زيرو - المصدر الأمثل للهاكرز",
        loading: {
            initializing: "جارِ تهيئة النظام..."
        },
        header: {
            home: "الرئيسية",
            programming: "البرمجة",
            hackingTools: "أدوات الاختراق",
            cybersecurity: "الأمن السيبراني",
            ai: "الذكاء الاصطناعي",
            tutorials: "الدروس",
            contact: "اتصل بنا",
            chat: "المحادثة"
        },
        hero: {
            welcome: "مرحباً بك في العالم الرقمي الخفي",
            subtitle: "مصدرك الأمثل للاختراق والبرمجة والأمن السيبراني.",
            getStarted: "ابدأ الآن",
            explore: "استكشف الأدوات"
        },
        categories: {
            title: "الفئات",
            programming: {
                title: "لغات البرمجة",
                description: "أتقن الكود الذي يشغل العالم الرقمي."
            },
            hacking: {
                title: "أدوات الاختراق",
                description: "أدوات قوية لاختبار الأمان والاختراق."
            },
            cybersecurity: {
                title: "الأمن السيبراني",
                description: "حماية الأنظمة والبيانات من التهديدات الرقمية."
            },
            ai: {
                title: "الذكاء الاصطناعي",
                description: "الحافة المتطورة للذكاء الحاسوبي."
            }
        },
        buttons: {
            readMore: "اقرأ المزيد",
            viewAll: "عرض الكل",
            download: "تحميل",
            learnMore: "اعرف المزيد",
            explore: "استكشاف"
        },
        tools: {
            title: "أدوات مميزة",
            subtitle: "اكتشف أدوات قوية لترسانة الأمان الخاصة بك",
            view: "عرض الأداة"
        },
        newsletter: {
            title: "اشترك في نشرتنا البريدية",
            description: "ابق على اطلاع بأحدث الأدوات والدروس وأخبار الأمن السيبراني.",
            subscribe: "اشتراك",
            emailPlaceholder: "عنوان بريدك الإلكتروني"
        },
        comments: {
            title: "تعليقات المجتمع",
            leaveComment: "اترك تعليقاً",
            yourName: "اسمك",
            yourEmail: "بريدك الإلكتروني",
            yourComment: "تعليقك",
            submit: "إرسال",
            loadMore: "تحميل المزيد"
        },
        footer: {
            resource: "المصدر الأمثل للمخترقين والمبرمجين",
            navigation: "التنقل",
            resources: "المصادر",
            contact: "اتصل بنا",
            copyright: "© 2025 زيرو. جميع الحقوق محفوظة. المحتوى على هذا الموقع لأغراض تعليمية فقط."
        },
        notifications: {
            languageChanged: "تم تغيير اللغة بنجاح!",
            themeChanged: "تم تغيير المظهر بنجاح!",
            commentAdded: "تمت إضافة التعليق بنجاح!",
            subscribed: "تم الاشتراك في النشرة البريدية!"
        },
        disclaimer: {
            title: "تنبيه هام",
            content: "جميع الأدوات والمعلومات المقدمة على هذا الموقع هي لأغراض تعليمية فقط. استخدام هذه الأدوات للوصول غير المصرح به إلى أنظمة الكمبيوتر غير قانوني ويعاقب عليه القانون. احصل دائمًا على تصريح مناسب قبل اختبار إجراءات الأمان. نحن لسنا مسؤولين عن أي سوء استخدام للمعلومات المقدمة."
        },
        chat: {
            title: "محادثة مجتمع الهاكرز",
            description: "انضم إلى مجتمع المخترقين وناقش الموضوعات في الوقت الفعلي. شارك المعرفة، اطرح الأسئلة، وتواصل مع أشخاص يشاركونك نفس الاهتمامات.",
            start: "ابدأ المحادثة",
            rules: "قواعد المحادثة",
            globalChat: "المحادثة العامة",
            welcome: "مرحباً بك في محادثة زيرو!",
            startConversation: "كن أول من يبدأ محادثة. ستظهر الرسائل هنا.",
            typePlaceholder: "اكتب رسالتك...",
            rulesTitle: "قواعد وإرشادات المحادثة",
            rule1Title: "احترام المستخدمين الآخرين",
            rule1Description: "كن محترماً مع المستخدمين الآخرين. لن يتم التسامح مع التحرش أو خطاب الكراهية أو الهجمات الشخصية.",
            rule2Title: "لا للأنشطة غير القانونية",
            rule2Description: "لا تناقش الأنشطة غير القانونية أو تشارك محتوى غير قانوني. هذه المنصة لأغراض تعليمية فقط.",
            rule3Title: "حماية خصوصيتك",
            rule3Description: "لا تشارك المعلومات الشخصية في المحادثة. تم إنشاء معرف المحادثة الخاص بك بشكل عشوائي لحماية خصوصيتك.",
            rule4Title: "عدم إرسال الرسائل المزعجة",
            rule4Description: "تجنب إرسال رسائل متكررة أو رموز تعبيرية مفرطة أو محتوى غير ذي صلة في المحادثة.",
            rule5Title: "اللغتان الإنجليزية والعربية",
            rule5Description: "يرجى استخدام اللغة الإنجليزية أو العربية في المحادثة للتواصل بشكل أفضل مع جميع المستخدمين."
        },
        terminal: {
            title: "الطرفية",
            welcomeMessage: "مرحباً بك في نظام زيرو الإصدار 1.0",
            helpMessage: "اكتب 'help' لرؤية الأوامر المتاحة.",
            availableCommands: "الأوامر المتاحة",
            commandNotFound: "الأمر غير موجود. اكتب 'help' للأوامر المتاحة.",
            enterCommand: "أدخل الأمر..."
        }
    },
    iq: {
        pageTitle: "زيرو - المصدر الأكو للهاكرز",
        loading: {
            initializing: "يثبت النظام..."
        },
        header: {
            home: "الرئيسية",
            programming: "البرمجة",
            hackingTools: "أدوات الهاكر",
            cybersecurity: "الأمن الرقمي",
            ai: "الذكاء الصناعي",
            tutorials: "الشروحات",
            contact: "اتصل بينا",
            chat: "الدردشة"
        },
        hero: {
            welcome: "هلا بيك بعالم الهاكر الخفي",
            subtitle: "مصدرك الأكو للهاكر والبرمجة والأمن الرقمي.",
            getStarted: "ابدأ هسه",
            explore: "استكشف الأدوات"
        },
        categories: {
            title: "الأقسام",
            programming: {
                title: "لغات البرمجة",
                description: "تعلم الكود اللي يشغل العالم الرقمي."
            },
            hacking: {
                title: "أدوات الهاكر",
                description: "أدوات قوية لفحص الأمان والاختراق."
            },
            cybersecurity: {
                title: "الأمن الرقمي",
                description: "حماية الأنظمة والبيانات من الاختراقات."
            },
            ai: {
                title: "الذكاء الصناعي",
                description: "أحدث التقنيات بالذكاء الصناعي."
            }
        },
        buttons: {
            readMore: "اقرأ أكثر",
            viewAll: "شوف الكل",
            download: "تنزيل",
            learnMore: "تعلم أكثر",
            explore: "استكشاف"
        },
        tools: {
            title: "أدوات مميزة",
            subtitle: "اكتشف أدوات قوية تساعدك بالهاكر والأمن الرقمي",
            view: "شوف الأداة"
        },
        newsletter: {
            title: "اشترك بالنشرة",
            description: "خليك متابع لأحدث الأدوات والشروحات وأخبار الأمن الرقمي.",
            subscribe: "اشتراك",
            emailPlaceholder: "ايميلك"
        },
        comments: {
            title: "تعليقات الناس",
            leaveComment: "اترك تعليق",
            yourName: "اسمك",
            yourEmail: "ايميلك",
            yourComment: "تعليقك",
            submit: "ارسل",
            loadMore: "حمل أكثر"
        },
        footer: {
            resource: "المصدر الأكو للهاكرز والمبرمجين",
            navigation: "التنقل",
            resources: "المصادر",
            contact: "اتصل بينا",
            copyright: "© 2025 زيرو. كل الحقوق محفوظة. المحتوى على هذا الموقع للتعليم بس."
        },
        notifications: {
            languageChanged: "تم تغيير اللغة!",
            themeChanged: "تم تغيير الشكل!",
            commentAdded: "نشرنا تعليقك!",
            subscribed: "تم الاشتراك بالنشرة!"
        },
        disclaimer: {
            title: "تنبيه مهم",
            content: "كل الأدوات والمعلومات بالموقع هذا للتعلم بس. استخدام الأدوات هاي للاختراق غير المسموح بيه يعتبر جريمة ويعاقب عليها القانون. لازم دائماً تحصل على إذن قبل ما تختبر أي نظام. ما مسؤولين عن أي استخدام سيء للمعلومات."
        },
        chat: {
            title: "دردشة مجتمع الهاكرز",
            description: "انضم للدردشة ويا الهاكرز وناقش المواضيع بالوقت الحقيقي. شارك معلوماتك، اسأل، واتعرف على ناس مهتمين بنفس اهتماماتك.",
            start: "ابدأ الدردشة",
            rules: "قواعد الدردشة",
            globalChat: "الدردشة العامة",
            welcome: "هلا بيك بدردشة زيرو!",
            startConversation: "كون أول واحد يبدأ محادثة. الرسائل راح تظهر هنا.",
            typePlaceholder: "اكتب رسالتك...",
            rulesTitle: "قواعد وإرشادات الدردشة",
            rule1Title: "احترم البقية",
            rule1Description: "خليك محترم ويا الناس الثانية. ما نسمح بالإساءة والتنمر والكلام السيء.",
            rule2Title: "ممنوع الأشياء الغير قانونية",
            rule2Description: "لا تناقش أشياء غير قانونية ولا تنشر محتوى ممنوع. هذي المنصة للتعلم بس.",
            rule3Title: "حافظ على خصوصيتك",
            rule3Description: "لا تنشر معلوماتك الشخصية بالدردشة. معرف الدردشة مسوي بطريقة عشوائية عشان يحمي خصوصيتك.",
            rule4Title: "لا ترسل كثير رسائل",
            rule4Description: "لا تكرر نفس الرسائل أو ترسل إيموجي كثير أو محتوى ما له علاقة بالموضوع.",
            rule5Title: "العربي والإنجليزي",
            rule5Description: "استخدم العربي أو الإنجليزي بالدردشة عشان الكل يكدر يتواصل ويا بعض."
        },
        terminal: {
            title: "الطرفية",
            welcomeMessage: "هلا بيك بنظام زيرو الإصدار 1.0",
            helpMessage: "اكتب 'help' عشان تشوف الأوامر المتاحة.",
            availableCommands: "الأوامر المتاحة",
            commandNotFound: "ما لكينا هذا الأمر. اكتب 'help' للأوامر المتاحة.",
            enterCommand: "ادخل الأمر..."
        }
    }
};

// Function to apply translations to the page
function applyTranslations() {
    const lang = localStorage.getItem('language') || 'en';
    
    // Get all elements with data-i18n attribute
    const elements = document.querySelectorAll('[data-i18n]');
    
    elements.forEach(element => {
        const key = element.getAttribute('data-i18n');
        const keys = key.split('.');
        
        // Navigate through the translations object using the keys
        let value = translations[lang];
        for (const k of keys) {
            if (value && value[k]) {
                value = value[k];
            } else {
                // If key doesn't exist, leave the element unchanged
                return;
            }
        }
        
        // Apply translation based on element type
        if (element.hasAttribute('data-i18n-attr')) {
            // Handle element attributes (like placeholder)
            const attrName = element.getAttribute('data-i18n-attr');
            element.setAttribute(attrName, value);
        } else if (element.tagName === 'INPUT' && element.getAttribute('type') === 'submit') {
            // Handle input submit buttons
            element.value = value;
        } else if (element.tagName === 'TEXTAREA' && element.hasAttribute('placeholder')) {
            // Handle textarea placeholders
            element.placeholder = value;
        } else {
            // Regular text content
            element.textContent = value;
        }
        
        // Update glitch data-text attributes for visual effects
        if (element.classList.contains('glitch') || element.classList.contains('glitch-title')) {
            element.setAttribute('data-text', value);
        }
    });
    
    // Handle document title
    if (translations[lang].pageTitle) {
        document.title = translations[lang].pageTitle;
    }
    
    // Apply RTL/LTR styles based on language
    if (lang === 'ar' || lang === 'iq') {
        document.documentElement.dir = 'rtl';
        document.body.classList.add('rtl');
        
        // Additional RTL-specific styling
        document.querySelectorAll('.btn i').forEach(icon => {
            icon.classList.add('rtl-icon');
        });
        
        // Fix alignment issues in RTL mode
        document.querySelectorAll('.tool-card, .category-card, .article-card').forEach(card => {
            card.classList.add('rtl-card');
        });
    } else {
        document.documentElement.dir = 'ltr';
        document.body.classList.remove('rtl');
        
        // Remove RTL-specific styling
        document.querySelectorAll('.btn i').forEach(icon => {
            icon.classList.remove('rtl-icon');
        });
        
        document.querySelectorAll('.tool-card, .category-card, .article-card').forEach(card => {
            card.classList.remove('rtl-card');
        });
    }
    
    // Show a small notification when language is changed (not on page load)
    const prevLang = localStorage.getItem('prev-language');
    if (prevLang && prevLang !== lang) {
        showNotification(translations[lang].notifications.languageChanged, 'success');
    }
    localStorage.setItem('prev-language', lang);
}

// Add to translations object
if (typeof translations === 'object') {
    // English page titles
    translations.en.pageTitle = "ZERO - Hacking & Programming Hub";
    
    // Arabic page titles
    translations.ar.pageTitle = "زيرو - مركز الاختراق والبرمجة";
    
    // Iraqi page titles
    translations.iq.pageTitle = "زيرو - مركز الهكر والبرمجة";
}

// Update translations for form placeholders
if (typeof translations === 'object') {
    // Newsletter placeholder
    translations.en.newsletter = translations.en.newsletter || {};
    translations.en.newsletter.emailPlaceholder = "Enter your email address";
    
    translations.ar.newsletter = translations.ar.newsletter || {};
    translations.ar.newsletter.emailPlaceholder = "أدخل بريدك الإلكتروني";
    
    translations.iq.newsletter = translations.iq.newsletter || {};
    translations.iq.newsletter.emailPlaceholder = "ادخل ايميلك";
    
    // Apply placeholder translations
    document.addEventListener('DOMContentLoaded', function() {
        const newsletterInput = document.querySelector('.newsletter-form input[type="email"]');
        if (newsletterInput) {
            const lang = localStorage.getItem('language') || 'en';
            newsletterInput.placeholder = translations[lang].newsletter.emailPlaceholder;
        }
    });
}

// Function to animate main content elements
function animateMainContent() {
    // Add fade-in class to main sections
    const sections = document.querySelectorAll('section');
    sections.forEach((section, index) => {
        setTimeout(() => {
            section.classList.add('fade-in');
        }, 200 * index);
    });
}

// Matrix rain effect
function initMatrixRain() {
    const matrixRain = document.querySelector('.matrix-rain');
    if (!matrixRain) return;
    
    // Create canvas element
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // Set canvas dimensions
    canvas.width = matrixRain.offsetWidth;
    canvas.height = matrixRain.offsetHeight;
    
    // Append canvas to matrix rain container
    matrixRain.appendChild(canvas);
    
    // Characters to display (including some Arabic and special characters)
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$+-*/=%"\'#&_(),.;:?!\\|{}<>[]^~أبجدةهوزحطيكلمنسعفصقرشتثخذضظغ';
    
    // Font size and columns
    const fontSize = 14;
    const columns = Math.floor(canvas.width / fontSize);
    
    // Array to track the y position of each column
    const drops = [];
    // Array to track the speed of each column
    const speeds = [];
    // Array to track the color of each column
    const colors = [];
    
    for (let i = 0; i < columns; i++) {
        drops[i] = Math.random() * -100;
        speeds[i] = Math.random() * 0.5 + 0.5; // Random speed between 0.5 and 1
        
        // Random green/cyan color based on theme
        let color;
        if (document.body.classList.contains('light-mode')) {
            // Red hacker theme
            const red = Math.floor(Math.random() * 100) + 155; // 155-255
            const green = Math.floor(Math.random() * 50); // 0-50
            const blue = Math.floor(Math.random() * 50); // 0-50
            color = `rgb(${red}, ${green}, ${blue})`;
        } else {
            // Green hacker theme
        const green = Math.floor(Math.random() * 100) + 155; // 155-255
        const blue = Math.floor(Math.random() * 100); // 0-100
            color = `rgb(0, ${green}, ${blue})`;
        }
        
        colors[i] = color;
    }
    
    // Draw the matrix rain
    function draw() {
        // Set semi-transparent black background to create trail effect
        ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Draw characters
        for (let i = 0; i < drops.length; i++) {
            // Random character
            const text = characters.charAt(Math.floor(Math.random() * characters.length));
            
            // Set text color and font
            ctx.font = `${fontSize}px monospace`;
            
            // First character in column is brighter
            if (drops[i] * fontSize < fontSize) {
                if (document.body.classList.contains('light-mode')) {
                    ctx.fillStyle = '#ff3333'; // Bright red for light mode
                } else {
                    ctx.fillStyle = '#ffffff'; // White for dark mode
                }
            } else {
                ctx.fillStyle = colors[i]; // Use the column's color
            }
            
            // Draw the character
            ctx.fillText(text, i * fontSize, drops[i] * fontSize);
            
            // Reset position if it's at the bottom or randomly
            if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
                drops[i] = 0;
                // Occasionally change the column's color
                if (Math.random() > 0.9) {
                    let newColor;
                    if (document.body.classList.contains('light-mode')) {
                        // Red theme
                        const red = Math.floor(Math.random() * 100) + 155; // 155-255
                        const green = Math.floor(Math.random() * 50); // 0-50
                        const blue = Math.floor(Math.random() * 50); // 0-50
                        newColor = `rgb(${red}, ${green}, ${blue})`;
                    } else {
                        // Green theme
                    const green = Math.floor(Math.random() * 100) + 155;
                    const blue = Math.floor(Math.random() * 100);
                        newColor = `rgb(0, ${green}, ${blue})`;
                    }
                    colors[i] = newColor;
                }
            }
            
            // Move the drop down at its specific speed
            drops[i] += speeds[i];
        }
        
        // Occasionally add a "pulse" effect
        if (Math.random() > 0.99) {
            if (document.body.classList.contains('light-mode')) {
                ctx.fillStyle = 'rgba(255, 0, 0, 0.3)'; // Red pulse for light mode
            } else {
                ctx.fillStyle = 'rgba(0, 255, 0, 0.3)'; // Green pulse for dark mode
            }
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
    }
    
    // Run the animation
    setInterval(draw, 30);
    
    // Resize handler
    window.addEventListener('resize', () => {
        canvas.width = matrixRain.offsetWidth;
        canvas.height = matrixRain.offsetHeight;
        
        // Recalculate columns
        const newColumns = Math.floor(canvas.width / fontSize);
        
        // Add new columns if needed
        while (drops.length < newColumns) {
            drops.push(Math.random() * -100);
            speeds.push(Math.random() * 0.5 + 0.5);
            
            let newColor;
            if (document.body.classList.contains('light-mode')) {
                // Red theme
                const red = Math.floor(Math.random() * 100) + 155;
                const green = Math.floor(Math.random() * 50);
                const blue = Math.floor(Math.random() * 50);
                newColor = `rgb(${red}, ${green}, ${blue})`;
            } else {
                // Green theme
            const green = Math.floor(Math.random() * 100) + 155;
            const blue = Math.floor(Math.random() * 100);
                newColor = `rgb(0, ${green}, ${blue})`;
            }
            
            colors.push(newColor);
        }
    });
    
    // Listen for theme changes
    const themeSwitch = document.getElementById('theme-switch');
    if (themeSwitch) {
        themeSwitch.addEventListener('change', updateMatrixColors);
    }
    
    // Update matrix colors when theme changes
    function updateMatrixColors() {
        for (let i = 0; i < colors.length; i++) {
            if (document.body.classList.contains('light-mode')) {
                // Red theme
                const red = Math.floor(Math.random() * 100) + 155;
                const green = Math.floor(Math.random() * 50);
                const blue = Math.floor(Math.random() * 50);
                colors[i] = `rgb(${red}, ${green}, ${blue})`;
            } else {
                // Green theme
                const green = Math.floor(Math.random() * 100) + 155;
                const blue = Math.floor(Math.random() * 100);
                colors[i] = `rgb(0, ${green}, ${blue})`;
            }
        }
    }
}

// Notification system
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <span>${message}</span>
            <button class="notification-close">&times;</button>
        </div>
    `;
    
    // Add to the DOM
    document.body.appendChild(notification);
    
    // Show with animation
    setTimeout(() => {
        notification.classList.add('show');
    }, 10);
    
    // Close button functionality
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => {
        notification.classList.remove('show');
        setTimeout(() => {
            notification.remove();
        }, 300);
    });
    
    // Auto-close after 5 seconds
    setTimeout(() => {
        if (document.body.contains(notification)) {
            notification.classList.remove('show');
            setTimeout(() => {
                notification.remove();
            }, 300);
        }
    }, 5000);
}

// Add CSS for notifications
const notificationStyles = document.createElement('style');
notificationStyles.textContent = `
    .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        max-width: 350px;
        background-color: var(--card-bg);
        border-left: 4px solid var(--info-color);
        border-radius: 4px;
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2), 0 0 15px rgba(0, 255, 255, 0.2);
        transform: translateX(120%);
        transition: transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        z-index: 1000;
        backdrop-filter: blur(5px);
    }
    
    .notification.show {
        transform: translateX(0);
    }
    
    .notification.success {
        border-left-color: var(--success-color);
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2), 0 0 15px rgba(12, 255, 12, 0.2);
    }
    
    .notification.warning {
        border-left-color: var(--warning-color);
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2), 0 0 15px rgba(255, 255, 0, 0.2);
    }
    
    .notification.error {
        border-left-color: var(--danger-color);
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.2), 0 0 15px rgba(255, 0, 0, 0.2);
    }
    
    .notification-content {
        padding: 15px 20px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        position: relative;
        overflow: hidden;
    }
    
    .notification-content::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.1), transparent);
        transform: translateX(-100%);
        animation: shimmer 2s infinite;
    }
    
    @keyframes shimmer {
        100% {
            transform: translateX(100%);
        }
    }
    
    .notification-close {
        background: none;
        border: none;
        color: var(--text-color-muted);
        font-size: 20px;
        cursor: pointer;
        margin-left: 10px;
        transition: all 0.3s ease;
    }
    
    .notification-close:hover {
        color: var(--text-color);
        transform: rotate(90deg);
    }
    
    .fade-in {
        animation: fadeIn 0.8s ease forwards;
        opacity: 0;
    }
    
    @keyframes fadeIn {
        from { opacity: 0; transform: translateY(20px); }
        to { opacity: 1; transform: translateY(0); }
    }

    /* RTL Support */
    .rtl {
        direction: rtl;
        text-align: right;
    }

    .rtl .header {
        flex-direction: row-reverse;
    }

    .rtl .notification {
        left: 20px;
        right: auto;
        border-left: none;
        border-right: 4px solid var(--info-color);
        transform: translateX(-120%);
    }

    .rtl .notification.show {
        transform: translateX(0);
    }

    .rtl .notification-close {
        margin-left: 0;
        margin-right: 10px;
    }

    .rtl .main-nav a::before {
        left: auto;
        right: 0;
        transform: translateX(100%);
    }

    .rtl .main-nav a:hover::before,
    .rtl .main-nav a.active::before {
        transform: translateX(0);
    }

    .rtl .btn i {
        transform: rotate(180deg);
    }

    .rtl .footer-column a::before {
        content: '<';
        margin-right: 0;
        margin-left: 5px;
        transform: translateX(10px);
    }

    .rtl .footer-column a:hover {
        padding-right: 15px;
        padding-left: 0;
    }

    .rtl .footer-column a:hover::before {
        transform: translateX(0);
        margin-left: 5px;
        margin-right: 0;
    }
`;

document.head.appendChild(notificationStyles);