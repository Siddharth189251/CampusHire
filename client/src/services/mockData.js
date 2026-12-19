export const DEMO_USERS = {
  student: {
    id: '6750a1b2c3d4e5f600000101',
    name: 'Aarav Sharma',
    email: 'aarav.sharma@campushire.edu',
    role: 'student',
  },
  admin: {
    id: '6750a1b2c3d4e5f600000201',
    name: 'Dr. Meera Nair',
    email: 'tpcell.admin@campushire.edu',
    role: 'admin',
  },
};

export const INITIAL_JOB_ROLES = [
  {
    _id: 'job-101',
    title: 'Full-Stack MERN Engineer',
    company: 'Veridian Cloud Systems',
    description:
      'Build scalable web portals using MongoDB, Express, React, and Node.js with RESTful APIs, JWT cookie auth, and responsive Tailwind CSS interfaces.',
    requiredSkills: ['React', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS', 'REST APIs'],
    isActive: true,
    createdBy: DEMO_USERS.admin.id,
    createdAt: '2026-12-10T09:30:00.000Z',
  },
  {
    _id: 'job-102',
    title: 'Backend Systems Developer',
    company: 'FinPulse Technologies',
    description:
      'Design high-throughput microservices, schema validation pipelines, and indexing strategies for low-latency financial data processing.',
    requiredSkills: ['Node.js', 'Express', 'MongoDB', 'Zod', 'Redis', 'Docker'],
    isActive: true,
    createdBy: DEMO_USERS.admin.id,
    createdAt: '2026-12-11T11:15:00.000Z',
  },
  {
    _id: 'job-103',
    title: 'Frontend React Engineer',
    company: 'PixelCraft Labs',
    description:
      'Craft accessible, high-performance single-page applications in React with strong state management, routing, and modern CSS architecture.',
    requiredSkills: ['React', 'JavaScript', 'Tailwind CSS', 'React Router', 'Accessibility', 'Git'],
    isActive: true,
    createdBy: DEMO_USERS.admin.id,
    createdAt: '2026-12-12T14:20:00.000Z',
  },
  {
    _id: 'job-104',
    title: 'AI / LLM Integration Associate',
    company: 'CortexBridge AI',
    description:
      'Integrate structured LLM JSON pipelines, prompt evaluation harnesses, and document parsing workflows into production SaaS tools.',
    requiredSkills: ['Node.js', 'Python', 'Prompt Engineering', 'REST APIs', 'JSON Schema', 'MongoDB'],
    isActive: true,
    createdBy: DEMO_USERS.admin.id,
    createdAt: '2026-12-13T08:45:00.000Z',
  },
  {
    _id: 'job-105',
    title: 'Cloud & DevOps Trainee',
    company: 'StratosInfra',
    description:
      'Automate CI/CD pipelines, containerized deployments, health monitoring, and environment configuration across staging and production.',
    requiredSkills: ['Linux', 'Docker', 'Git', 'CI/CD', 'AWS', 'Networking'],
    isActive: true,
    createdBy: DEMO_USERS.admin.id,
    createdAt: '2026-12-14T10:00:00.000Z',
  },
  {
    _id: 'job-106',
    title: 'Software Development Engineer I',
    company: 'NexaScale Commerce',
    description:
      'Collaborate across product teams to deliver reliable checkout, inventory, and analytics modules with thorough testing.',
    requiredSkills: ['Data Structures', 'Algorithms', 'JavaScript', 'SQL', 'React', 'Node.js'],
    isActive: true,
    createdBy: DEMO_USERS.admin.id,
    createdAt: '2026-12-15T16:10:00.000Z',
  },
  {
    _id: 'job-107',
    title: 'QA Automation Engineer',
    company: 'ShieldGuard QA',
    description:
      'Author end-to-end browser test suites, API contract checks, and regression workflows for enterprise web platforms.',
    requiredSkills: ['JavaScript', 'Playwright', 'REST APIs', 'CI/CD', 'Git', 'Testing'],
    isActive: true,
    createdBy: DEMO_USERS.admin.id,
    createdAt: '2026-12-16T12:30:00.000Z',
  },
  {
    _id: 'job-108',
    title: 'Data Platform Analyst',
    company: 'MetricFlow Analytics',
    description:
      'Model aggregation pipelines, optimize database queries, and build internal dashboards for cohort performance insights.',
    requiredSkills: ['SQL', 'MongoDB', 'Python', 'Data Modeling', 'REST APIs', 'Git'],
    isActive: false,
    createdBy: DEMO_USERS.admin.id,
    createdAt: '2026-12-08T09:00:00.000Z',
  },
];

export const INITIAL_RESUME_SCANS = [
  {
    _id: 'scan-501',
    userId: DEMO_USERS.student.id,
    jobRoleId: 'job-101',
    jobTitle: 'Full-Stack MERN Engineer',
    company: 'Veridian Cloud Systems',
    fileName: 'Aarav_Sharma_MERN_Resume.pdf',
    heuristicScore: 84,
    matchedSkills: ['React', 'Node.js', 'Express', 'MongoDB', 'Tailwind CSS'],
    missingSkills: ['REST APIs'],
    feedback:
      'Strong full-stack MERN project foundation. Explicitly highlight REST API versioning, error-handling middleware, and response status conventions in your project bullets.',
    createdAt: '2026-12-15T15:20:00.000Z',
  },
  {
    _id: 'scan-502',
    userId: DEMO_USERS.student.id,
    jobRoleId: 'job-102',
    jobTitle: 'Backend Systems Developer',
    company: 'FinPulse Technologies',
    fileName: 'Aarav_Sharma_MERN_Resume.pdf',
    heuristicScore: 68,
    matchedSkills: ['Node.js', 'Express', 'MongoDB'],
    missingSkills: ['Zod', 'Redis', 'Docker'],
    feedback:
      'Good Node/MongoDB core, but backend roles expect schema validation (Zod), caching fundamentals (Redis), and containerization experience (Docker).',
    createdAt: '2026-12-16T11:05:00.000Z',
  },
  {
    _id: 'scan-503',
    userId: DEMO_USERS.student.id,
    jobRoleId: 'job-103',
    jobTitle: 'Frontend React Engineer',
    company: 'PixelCraft Labs',
    fileName: 'Aarav_Sharma_Frontend_CV.pdf',
    heuristicScore: 88,
    matchedSkills: ['React', 'JavaScript', 'Tailwind CSS', 'React Router', 'Git'],
    missingSkills: ['Accessibility'],
    feedback:
      'Excellent frontend stack alignment. Add measurable WCAG accessibility improvements (ARIA roles, keyboard navigation, contrast audits) to stand out.',
    createdAt: '2026-12-17T09:40:00.000Z',
  },
];

export const MOCK_BATCH_ANALYTICS = {
  totalStudents: 184,
  totalScans: 412,
  averageHeuristicScore: 73,
  mockInterviewsCompleted: 268,
  topMissingSkills: [
    { skill: 'Docker', missingCount: 118, percentage: 64 },
    { skill: 'System Design / Caching (Redis)', missingCount: 104, percentage: 57 },
    { skill: 'Automated Testing (Playwright / Jest)', missingCount: 92, percentage: 50 },
    { skill: 'Accessibility (WCAG / ARIA)', missingCount: 81, percentage: 44 },
    { skill: 'Schema Validation (Zod)', missingCount: 69, percentage: 38 },
  ],
  readinessBands: [
    { label: 'Placement Ready (80-100%)', count: 54, color: 'bg-emerald-400' },
    { label: 'Developing (60-79%)', count: 89, color: 'bg-sky-400' },
    { label: 'Needs Upskilling (<60%)', count: 41, color: 'bg-amber-400' },
  ],
};
