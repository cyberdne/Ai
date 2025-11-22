const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { hashPassword } = require('./utils/auth');
const mongoose = require('mongoose');
require('dotenv').config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

// Make sure .env file exists
const createEnvFile = () => {
  const envPath = path.join(__dirname, '..', '.env');
  
  if (!fs.existsSync(envPath)) {
    console.log('Creating .env file...');
    const defaultEnv = `
PORT=5000
MONGO_URI=mongodb://localhost:27017/ai-coding-assistant
JWT_SECRET=your_jwt_secret_change_this
NODE_ENV=development
`;
    fs.writeFileSync(envPath, defaultEnv);
    console.log('Created .env file with default settings.');
  } else {
    console.log('.env file already exists.');
  }
};

// Create directories if they don't exist
const createDirectories = () => {
  const dirs = [
    path.join(__dirname, 'logs'),
    path.join(__dirname, 'config'),
  ];
  
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`Created directory: ${dir}`);
    }
  });
};

// Create admin user
const createAdminUser = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    
    const User = require('./models/user');
    const existingAdmin = await User.findOne({ role: 'admin' });
    
    if (existingAdmin) {
      console.log('Admin user already exists.');
      return;
    }
    
    return new Promise((resolve) => {
      rl.question('Create admin user\nUsername: ', (username) => {
        rl.question('Password: ', async (password) => {
          rl.question('Email: ', async (email) => {
            const hashedPassword = await hashPassword(password);
            
            const newAdmin = new User({
              username,
              email,
              password: hashedPassword,
              role: 'admin',
              usageLimits: {
                isUnlimited: true,
                tokensLeft: Infinity,
                requestsPerDay: Infinity
              }
            });
            
            await newAdmin.save();
            console.log('Admin user created successfully.');
            resolve();
          });
        });
      });
    });
  } catch (error) {
    console.error('Error creating admin user:', error);
  }
};

const setup = async () => {
  try {
    createEnvFile();
    createDirectories();
    await createAdminUser();
    console.log('Setup completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Setup failed:', error);
    process.exit(1);
  } finally {
    rl.close();
  }
};

setup();
