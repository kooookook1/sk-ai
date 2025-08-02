/**
 * Database Initialization Script
 * Creates initial rooms and system data
 */

const mongoose = require('mongoose');
const Room = require('../models/Room');
const User = require('../models/User');
require('dotenv').config();

async function initializeDatabase() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/zero-chat', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ Connected to MongoDB');
    
    // Create default rooms
    console.log('🏠 Creating default rooms...');
    
    const defaultRooms = [
      {
        roomId: 'general',
        name: 'عام',
        description: 'المحادثة العامة للموقع',
        type: 'public',
        category: 'general',
        settings: {
          isActive: true,
          allowGuests: true,
          maxUsers: 1000
        },
        appearance: {
          icon: 'fas fa-comments',
          color: '#3b82f6'
        },
        rules: [
          {
            title: 'احترام الآخرين',
            description: 'يجب احترام جميع المستخدمين وعدم الإساءة لأي شخص',
            order: 1
          },
          {
            title: 'عدم إرسال محتوى مسيء',
            description: 'ممنوع إرسال محتوى مسيء أو غير لائق',
            order: 2
          },
          {
            title: 'عدم السبام',
            description: 'ممنوع إرسال رسائل متكررة أو سبام',
            order: 3
          }
        ],
        tags: ['عام', 'دردشة', 'مجتمع'],
        metadata: {
          language: 'ar',
          region: 'global',
          ageGroup: 'all',
          topics: ['عام', 'دردشة', 'تعارف']
        }
      },
      {
        roomId: 'technical',
        name: 'تقني',
        description: 'مناقشات تقنية وبرمجة وأمن سيبراني',
        type: 'public',
        category: 'technical',
        settings: {
          isActive: true,
          allowGuests: true,
          maxUsers: 500
        },
        appearance: {
          icon: 'fas fa-code',
          color: '#10b981'
        },
        rules: [
          {
            title: 'محتوى تقني فقط',
            description: 'يجب أن يكون المحتوى تقني أو برمجي',
            order: 1
          },
          {
            title: 'مساعدة المبتدئين',
            description: 'تشجيع المساعدة والتعلم المشترك',
            order: 2
          }
        ],
        tags: ['تقني', 'برمجة', 'أمن سيبراني'],
        metadata: {
          language: 'ar',
          region: 'global',
          ageGroup: '13+',
          topics: ['برمجة', 'أمن سيبراني', 'تقنيات', 'تعلم']
        }
      },
      {
        roomId: 'support',
        name: 'دعم',
        description: 'الدعم الفني والمساعدة في حل المشاكل',
        type: 'public',
        category: 'support',
        settings: {
          isActive: true,
          allowGuests: true,
          maxUsers: 300
        },
        appearance: {
          icon: 'fas fa-headset',
          color: '#f59e0b'
        },
        rules: [
          {
            title: 'مساعدة صادقة',
            description: 'يجب تقديم مساعدة صادقة ومفيدة',
            order: 1
          },
          {
            title: 'احترام طلبات المساعدة',
            description: 'احترام جميع طلبات المساعدة',
            order: 2
          }
        ],
        tags: ['دعم', 'مساعدة', 'مشاكل'],
        metadata: {
          language: 'ar',
          region: 'global',
          ageGroup: 'all',
          topics: ['دعم فني', 'مساعدة', 'حل مشاكل']
        }
      },
      {
        roomId: 'casual',
        name: 'دردشة حرة',
        description: 'دردشة عادية وترفيهية',
        type: 'public',
        category: 'casual',
        settings: {
          isActive: true,
          allowGuests: true,
          maxUsers: 400
        },
        appearance: {
          icon: 'fas fa-smile',
          color: '#8b5cf6'
        },
        rules: [
          {
            title: 'دردشة ودية',
            description: 'دردشة ودية وممتعة',
            order: 1
          },
          {
            title: 'عدم الإساءة',
            description: 'ممنوع الإساءة أو التحرش',
            order: 2
          }
        ],
        tags: ['دردشة', 'ترفيه', 'تعارف'],
        metadata: {
          language: 'ar',
          region: 'global',
          ageGroup: 'all',
          topics: ['دردشة', 'ترفيه', 'تعارف', 'أخبار']
        }
      },
      {
        roomId: 'gaming',
        name: 'ألعاب',
        description: 'مناقشات الألعاب والمسابقات',
        type: 'public',
        category: 'gaming',
        settings: {
          isActive: true,
          allowGuests: true,
          maxUsers: 300
        },
        appearance: {
          icon: 'fas fa-gamepad',
          color: '#ef4444'
        },
        rules: [
          {
            title: 'ألعاب فقط',
            description: 'مناقشات الألعاب والمسابقات فقط',
            order: 1
          },
          {
            title: 'احترام اللاعبين',
            description: 'احترام جميع اللاعبين',
            order: 2
          }
        ],
        tags: ['ألعاب', 'مسابقات', 'ترفيه'],
        metadata: {
          language: 'ar',
          region: 'global',
          ageGroup: '13+',
          topics: ['ألعاب', 'مسابقات', 'ترفيه']
        }
      },
      {
        roomId: 'news',
        name: 'أخبار',
        description: 'أخبار التقنية والعالم',
        type: 'public',
        category: 'news',
        settings: {
          isActive: true,
          allowGuests: true,
          maxUsers: 200
        },
        appearance: {
          icon: 'fas fa-newspaper',
          color: '#06b6d4'
        },
        rules: [
          {
            title: 'أخبار موثوقة',
            description: 'مشاركة أخبار موثوقة وصحيحة',
            order: 1
          },
          {
            title: 'عدم نشر الشائعات',
            description: 'ممنوع نشر الشائعات أو الأخبار الكاذبة',
            order: 2
          }
        ],
        tags: ['أخبار', 'تقنية', 'عالم'],
        metadata: {
          language: 'ar',
          region: 'global',
          ageGroup: 'all',
          topics: ['أخبار', 'تقنية', 'عالم', 'تطورات']
        }
      }
    ];

    for (const roomData of defaultRooms) {
      const existingRoom = await Room.findOne({ roomId: roomData.roomId });
      
      if (!existingRoom) {
        const room = new Room(roomData);
        await room.save();
        console.log(`✅ Created room: ${roomData.name}`);
      } else {
        console.log(`⏭️  Room already exists: ${roomData.name}`);
      }
    }

    // Create system admin user
    console.log('👤 Creating system admin...');
    
    const adminData = {
      userId: 'admin_system',
      username: 'admin',
      displayName: 'مدير النظام',
      email: 'admin@zero-hacking-hub.com',
      role: 'superadmin',
      permissions: [
        'send_messages',
        'upload_files',
        'send_voice',
        'pin_messages',
        'delete_messages',
        'ban_users',
        'manage_rooms',
        'view_analytics'
      ],
      preferences: {
        theme: 'dark',
        language: 'ar',
        notifications: {
          enabled: true,
          sound: true,
          mentions: true,
          directMessages: true
        }
      }
    };

    const existingAdmin = await User.findOne({ userId: adminData.userId });
    
    if (!existingAdmin) {
      const admin = new User(adminData);
      await admin.save();
      console.log('✅ Created system admin');
    } else {
      console.log('⏭️  System admin already exists');
    }

    console.log('🎉 Database initialization completed successfully!');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

// Run initialization
if (require.main === module) {
  initializeDatabase();
}

module.exports = { initializeDatabase }; 