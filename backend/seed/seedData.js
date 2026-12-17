require('dotenv').config();
const connectDB = require('../config/db');
const User = require('../models/User');
const Mentor = require('../models/Mentor');
const Workshop = require('../models/Workshop');
const Registration = require('../models/Registration');
const Attendance = require('../models/Attendance');
const { generateCheckInCredentials } = require('../utils/qrHelper');

const seedDatabase = async ({ force = false } = {}) => {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    return { seeded: false, message: 'Database already populated.' };
  }

  if (force) {
    await Promise.all([
      Attendance.deleteMany({}),
      Registration.deleteMany({}),
      Workshop.deleteMany({}),
      Mentor.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  // Create Admin, Mentors, and Students sequentially so password hashing hooks run
  const admin = await User.create({
    name: 'Dr. Kavya Nair',
    email: 'admin@eventsync.edu',
    password: 'Password@123',
    role: 'admin',
    department: 'Academic Innovation Cell',
    phone: '+91 98765 10001',
  });

  const mentorUser1 = await User.create({
    name: 'Ananya Sharma',
    email: 'mentor.ananya@eventsync.edu',
    password: 'Password@123',
    role: 'mentor',
    department: 'Computer Science',
    phone: '+91 98765 10002',
  });

  const mentorUser2 = await User.create({
    name: 'Rahul Verma',
    email: 'mentor.rahul@eventsync.edu',
    password: 'Password@123',
    role: 'mentor',
    department: 'AI & Data Science',
    phone: '+91 98765 10003',
  });

  const students = [];
  const studentSeeds = [
    {
      name: 'Arjun Krishnan',
      email: 'arjun@student.edu',
      studentId: 'STU2026001',
      department: 'Computer Science',
      year: '3rd Year',
      phone: '+91 98401 11001',
    },
    {
      name: 'Priya Dharshini',
      email: 'priya@student.edu',
      studentId: 'STU2026002',
      department: 'Information Technology',
      year: '3rd Year',
      phone: '+91 98401 11002',
    },
    {
      name: 'Karthik Subramanian',
      email: 'karthik@student.edu',
      studentId: 'STU2026003',
      department: 'AI & Data Science',
      year: '2nd Year',
      phone: '+91 98401 11003',
    },
    {
      name: 'Divya Bharathi',
      email: 'divya@student.edu',
      studentId: 'STU2026004',
      department: 'Electronics & Comm.',
      year: '4th Year',
      phone: '+91 98401 11004',
    },
    {
      name: 'Vikram Aditya',
      email: 'vikram@student.edu',
      studentId: 'STU2026005',
      department: 'Computer Science',
      year: '2nd Year',
      phone: '+91 98401 11005',
    },
  ];

  for (const s of studentSeeds) {
    const created = await User.create({
      ...s,
      password: 'Password@123',
      role: 'student',
    });
    students.push(created);
  }

  const mentor1 = await Mentor.create({
    user: mentorUser1._id,
    specialization: 'Full-Stack MERN & Real-Time Architecture',
    designation: 'Lead Technical Mentor',
    bio: 'Guides student teams in building scalable React, Node.js, and Socket.IO cloud applications.',
  });

  const mentor2 = await Mentor.create({
    user: mentorUser2._id,
    specialization: 'Generative AI, LLMs & Cloud DevOps',
    designation: 'Principal AI Mentor',
    bio: 'Mentors applied machine learning workshops, prompt engineering labs, and production deployments.',
  });

  const today = new Date();
  const addDays = (days) => {
    const d = new Date(today);
    d.setDate(d.getDate() + days);
    return d;
  };

  const workshop1 = await Workshop.create({
    title: 'Full-Stack MERN & Real-Time Socket.IO Lab',
    description:
      'Hands-on engineering workshop covering REST APIs, MongoDB data modeling, JWT authentication, and real-time dashboards with Socket.IO and Tailwind CSS.',
    category: 'Full-Stack Development',
    date: addDays(0),
    startTime: '09:30 AM',
    endTime: '04:00 PM',
    venue: 'Cybernaut Innovation Lab A',
    capacity: 60,
    status: 'ongoing',
    mentor: mentor1._id,
    createdBy: admin._id,
    checkInCode: 'WS-MERN',
    tags: ['React', 'Node.js', 'MongoDB', 'Socket.IO'],
  });

  const workshop2 = await Workshop.create({
    title: 'Applied Generative AI & RAG Systems Bootcamp',
    description:
      'Build retrieval-augmented generation pipelines, vector search indexes, and evaluation harnesses for modern AI applications.',
    category: 'AI & Machine Learning',
    date: addDays(3),
    startTime: '10:00 AM',
    endTime: '04:30 PM',
    venue: 'Main Auditorium - Block B',
    capacity: 80,
    status: 'upcoming',
    mentor: mentor2._id,
    createdBy: admin._id,
    checkInCode: 'WS-AI26',
    tags: ['GenAI', 'RAG', 'Python', 'Embeddings'],
  });

  const workshop3 = await Workshop.create({
    title: 'Cloud Deployment, Docker & CI/CD on Render',
    description:
      'Learn containerization fundamentals, environment secrets management, zero-downtime cloud deployments, and production monitoring.',
    category: 'Cloud & DevOps',
    date: addDays(7),
    startTime: '09:00 AM',
    endTime: '01:30 PM',
    venue: 'Seminar Hall 204',
    capacity: 45,
    status: 'upcoming',
    mentor: mentor1._id,
    createdBy: admin._id,
    checkInCode: 'WS-CLD7',
    tags: ['DevOps', 'Docker', 'Render', 'CI/CD'],
  });

  const workshop4 = await Workshop.create({
    title: 'UI/UX Design Systems & SaaS Dashboards',
    description:
      'Craft crisp, accessible SaaS interfaces using Tailwind CSS, responsive grid layouts, data visualization with Recharts, and component tokens.',
    category: 'UI/UX Design',
    date: addDays(-2),
    startTime: '10:00 AM',
    endTime: '03:00 PM',
    venue: 'Design Studio 102',
    capacity: 40,
    status: 'completed',
    mentor: mentor2._id,
    createdBy: admin._id,
    checkInCode: 'WS-UIUX',
    tags: ['Tailwind', 'UI/UX', 'Recharts', 'Accessibility'],
  });

  mentor1.assignedWorkshops = [workshop1._id, workshop3._id];
  mentor2.assignedWorkshops = [workshop2._id, workshop4._id];

  // Create Registrations with mix of approved, pending, rejected
  const approveRegistrationWithQR = async (student, workshop, notes) => {
    const reg = await Registration.create({
      student: student._id,
      workshop: workshop._id,
      status: 'approved',
      reviewedBy: admin._id,
      reviewedAt: new Date(),
      notes,
    });
    const creds = await generateCheckInCredentials({
      registrationId: reg._id,
      studentId: student._id,
      workshopId: workshop._id,
    });
    reg.checkInId = creds.checkInId;
    reg.qrToken = creds.qrToken;
    reg.qrCodeDataUrl = creds.qrCodeDataUrl;
    await reg.save();
    return reg;
  };

  // Workshop 1 registrations (3 approved, 1 pending, 1 rejected)
  const reg1 = await approveRegistrationWithQR(
    students[0],
    workshop1,
    'Building real-time campus event tracker'
  );
  const reg2 = await approveRegistrationWithQR(
    students[1],
    workshop1,
    'Interested in Socket.IO and JWT auth'
  );
  const reg3 = await approveRegistrationWithQR(
    students[2],
    workshop1,
    'Working on full-stack club portal'
  );
  await Registration.create({
    student: students[3]._id,
    workshop: workshop1._id,
    status: 'pending',
    notes: 'Want to learn MERN backend architecture',
  });
  await Registration.create({
    student: students[4]._id,
    workshop: workshop1._id,
    status: 'rejected',
    reviewedBy: admin._id,
    reviewedAt: new Date(),
    rejectionReason: 'Prerequisite JavaScript assessment not submitted',
    notes: 'Beginner eager to join',
  });

  // Workshop 2 registrations (2 approved, 1 pending)
  const reg4 = await approveRegistrationWithQR(
    students[0],
    workshop2,
    'Exploring RAG chatbot for library search'
  );
  await approveRegistrationWithQR(
    students[3],
    workshop2,
    'Final year capstone on LLM evaluation'
  );
  await Registration.create({
    student: students[1]._id,
    workshop: workshop2._id,
    status: 'pending',
    notes: 'Interested in vector databases',
  });

  // Workshop 4 completed registrations (2 approved)
  const reg5 = await approveRegistrationWithQR(
    students[1],
    workshop4,
    'SaaS analytics dashboard design'
  );
  const reg6 = await approveRegistrationWithQR(
    students[4],
    workshop4,
    'Component library prototyping'
  );

  // Create Attendance records (leaving reg3 approved & unchecked-in for immediate QR test!)
  const now = new Date();
  const earlier = (minsAgo) => new Date(now.getTime() - minsAgo * 60000);

  await Attendance.create({
    registration: reg1._id,
    student: students[0]._id,
    workshop: workshop1._id,
    status: 'present',
    checkInMethod: 'qr_scan',
    checkedInAt: earlier(95),
    markedBy: admin._id,
  });

  await Attendance.create({
    registration: reg2._id,
    student: students[1]._id,
    workshop: workshop1._id,
    status: 'present',
    checkInMethod: 'checkin_id',
    checkedInAt: earlier(60),
    markedBy: admin._id,
  });

  await Attendance.create({
    registration: reg5._id,
    student: students[1]._id,
    workshop: workshop4._id,
    status: 'present',
    checkInMethod: 'qr_scan',
    checkedInAt: earlier(2880),
    markedBy: admin._id,
  });

  await Attendance.create({
    registration: reg6._id,
    student: students[4]._id,
    workshop: workshop4._id,
    status: 'present',
    checkInMethod: 'manual',
    checkedInAt: earlier(2850),
    markedBy: admin._id,
  });

  // Add Mentor project implementation reviews
  mentor1.projectNotes = [
    {
      workshop: workshop1._id,
      student: students[0]._id,
      projectTitle: 'CampusPulse Live Event Tracker',
      progressPercentage: 85,
      status: 'Reviewed',
      remarks: 'Strong Socket.IO event architecture and clean MongoDB schema design.',
      reviewedAt: earlier(30),
    },
    {
      workshop: workshop1._id,
      student: students[1]._id,
      projectTitle: 'SmartLab Queue & Seat Allocator',
      progressPercentage: 65,
      status: 'In Progress',
      remarks: 'JWT auth working cleanly; continue adding CSV export tests.',
      reviewedAt: earlier(15),
    },
  ];
  await mentor1.save();

  mentor2.projectNotes = [
    {
      workshop: workshop4._id,
      student: students[1]._id,
      projectTitle: 'Cybernaut Analytics UI Kit',
      progressPercentage: 100,
      status: 'Completed',
      remarks: 'Responsive layout and accessibility contrast ratios verified.',
      reviewedAt: earlier(1440),
    },
  ];
  await mentor2.save();

  console.log('Seed data inserted successfully!');
  console.log('Demo Accounts (Password for all: Password@123):');
  console.log('  Admin  : admin@eventsync.edu');
  console.log('  Mentor : mentor.ananya@eventsync.edu');
  console.log('  Student: arjun@student.edu | priya@student.edu | karthik@student.edu');
  console.log(`  Ready-to-scan Check-in ID (Karthik - Workshop 1): ${reg3.checkInId}`);
  console.log(`  Ready-to-scan Check-in ID (Arjun - Workshop 2): ${reg4.checkInId}`);

  return { seeded: true };
};

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedDatabase({ force: true });
      process.exit(0);
    } catch (error) {
      console.error('Seeding error:', error);
      process.exit(1);
    }
  })();
}

module.exports = seedDatabase;
