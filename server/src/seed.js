import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from './models/User.js';
import JobRole from './models/JobRole.js';

dotenv.config({ path: new URL('../.env', import.meta.url), override: true });

const SEED_ADMIN = {
  name: 'Dr. Meera Nair (T&P Admin)',
  email: (process.env.SEED_ADMIN_EMAIL || 'admin@campushire.edu').trim().toLowerCase(),
  password: process.env.SEED_ADMIN_PASSWORD || 'Admin@123456',
  role: 'admin',
};

const SEED_STUDENT = {
  name: 'Aarav Sharma',
  email: (process.env.SEED_STUDENT_EMAIL || 'student@campushire.edu').trim().toLowerCase(),
  password: process.env.SEED_STUDENT_PASSWORD || 'Student@123456',
  role: 'student',
};

const SEED_JOB_ROLES = [
  {
    title: 'Full-Stack MERN Engineer',
    company: 'Veridian Cloud Systems',
    description:
      'Build scalable web portals using MongoDB, Express, React, and Node.js with RESTful APIs, JWT cookie auth, and responsive Tailwind CSS interfaces.',
    requiredSkills: ['React', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS', 'REST APIs'],
    isActive: true,
  },
  {
    title: 'Backend Systems Developer',
    company: 'FinPulse Technologies',
    description:
      'Design high-throughput microservices, schema validation pipelines, and indexing strategies for low-latency financial data processing.',
    requiredSkills: ['Node.js', 'Express', 'MongoDB', 'Zod', 'Redis', 'Docker'],
    isActive: true,
  },
  {
    title: 'Frontend React Engineer',
    company: 'PixelCraft Labs',
    description:
      'Craft accessible, high-performance single-page applications in React with strong state management, routing, and modern CSS architecture.',
    requiredSkills: ['React', 'JavaScript', 'Tailwind CSS', 'React Router', 'Accessibility', 'Git'],
    isActive: true,
  },
  {
    title: 'AI / LLM Integration Associate',
    company: 'CortexBridge AI',
    description:
      'Integrate structured LLM JSON pipelines, prompt evaluation harnesses, and document parsing workflows into production SaaS tools.',
    requiredSkills: ['Node.js', 'Python', 'Prompt Engineering', 'REST APIs', 'JSON Schema', 'MongoDB'],
    isActive: true,
  },
  {
    title: 'Cloud & DevOps Trainee',
    company: 'StratosInfra',
    description:
      'Automate CI/CD pipelines, containerized deployments, health monitoring, and environment configuration across staging and production.',
    requiredSkills: ['Linux', 'Docker', 'Git', 'CI/CD', 'AWS', 'Networking'],
    isActive: true,
  },
  {
    title: 'Software Development Engineer I',
    company: 'NexaScale Commerce',
    description:
      'Collaborate across product teams to deliver reliable checkout, inventory, and analytics modules with thorough testing.',
    requiredSkills: ['Data Structures', 'Algorithms', 'JavaScript', 'SQL', 'React', 'Node.js'],
    isActive: true,
  },
];

async function upsertUser({ name, email, password, role }) {
  const passwordHash = await bcrypt.hash(password, 10);
  let user = await User.findOne({ email });

  if (!user) {
    user = await User.create({
      name,
      email,
      passwordHash,
      authProvider: 'local',
      role,
    });
    console.log(`Created ${role} user: ${email}`);
  } else {
    if (user.role !== role) {
      user.role = role;
    }
    if (!user.passwordHash) {
      user.passwordHash = passwordHash;
    }
    await user.save();
    console.log(`Verified ${role} user: ${email}`);
  }

  return user;
}

async function runSeed() {
  const mongoUri = process.env.MONGO_URI?.trim();
  if (!mongoUri) {
    throw new Error('MONGO_URI is empty in server/.env');
  }

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
  console.log('MongoDB connected for seeding');

  const adminUser = await upsertUser(SEED_ADMIN);
  await upsertUser(SEED_STUDENT);

  const existingCount = await JobRole.countDocuments();
  if (existingCount === 0) {
    const docs = SEED_JOB_ROLES.map((role) => ({
      ...role,
      createdBy: adminUser._id,
    }));
    await JobRole.insertMany(docs);
    console.log(`Inserted ${docs.length} initial JobRole listings`);
  } else {
    console.log(`JobRole collection already has ${existingCount} documents; skipping insert`);
  }

  await mongoose.disconnect();
  console.log('Seed completed cleanly');
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
