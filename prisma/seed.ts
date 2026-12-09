import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

const prisma = new PrismaClient();

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function monthsAgo(months: number, day = 12): Date {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  d.setDate(day);
  return d;
}

function dateKeyOf(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function upcomingBirthdayDob(daysUntilBirthday: number, ageYears: number): Date {
  const target = daysFromNow(daysUntilBirthday);
  return new Date(
    target.getFullYear() - ageYears,
    target.getMonth(),
    target.getDate()
  );
}

async function generateDemoMediaAssets() {
  const dir = path.join(process.cwd(), "public", "demo-media");
  await mkdir(dir, { recursive: true });

  const cards = [
    {
      name: "contemporary-showcase.svg",
      title: "Contemporary Stage Showcase",
      subtitle: "Annual Winter Gala Rehearsal",
      c1: "#4c1d95",
      c2: "#2563eb",
    },
    {
      name: "hiphop-cypher.svg",
      title: "Urban Hip-Hop Cypher",
      subtitle: "Studio B Freestyle Session",
      c1: "#0f172a",
      c2: "#7c3aed",
    },
    {
      name: "ballet-barre.svg",
      title: "Classical Ballet Technique",
      subtitle: "Pointe & Alignment Intensive",
      c1: "#312e81",
      c2: "#ec4899",
    },
    {
      name: "kathak-rhythm.svg",
      title: "Kathak Footwork & Taal",
      subtitle: "Classical Heritage Ensemble",
      c1: "#701a75",
      c2: "#f59e0b",
    },
    {
      name: "salsa-social.svg",
      title: "Latin & Salsa Night",
      subtitle: "Partnerwork & Musicality",
      c1: "#1e1b4b",
      c2: "#06b6d4",
    },
    {
      name: "championship-trophy.svg",
      title: "Regional Championship Finals",
      subtitle: "First Place Ensemble Award",
      c1: "#1e293b",
      c2: "#8b5cf6",
    },
  ];

  for (const card of cards) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${card.c1}"/>
      <stop offset="100%" stop-color="${card.c2}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="520" fill="url(#g)" rx="24"/>
  <circle cx="650" cy="120" r="160" fill="rgba(255,255,255,0.08)"/>
  <circle cx="140" cy="420" r="190" fill="rgba(255,255,255,0.06)"/>
  <path d="M120 350 Q 280 210 420 290 T 700 180" stroke="rgba(255,255,255,0.35)" stroke-width="5" fill="none"/>
  <path d="M100 390 Q 290 250 450 320 T 720 220" stroke="rgba(255,255,255,0.2)" stroke-width="3" fill="none"/>
  <rect x="48" y="48" width="150" height="32" rx="16" fill="rgba(255,255,255,0.16)"/>
  <text x="123" y="69" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#ffffff" text-anchor="middle">DANCEFLOW PRO</text>
  <text x="52" y="405" font-family="system-ui, sans-serif" font-size="32" font-weight="700" fill="#ffffff">${card.title}</text>
  <text x="52" y="445" font-family="system-ui, sans-serif" font-size="18" fill="rgba(255,255,255,0.82)">${card.subtitle}</text>
</svg>`;
    await writeFile(path.join(dir, card.name), svg, "utf8");
  }
}

async function main() {
  await generateDemoMediaAssets();

  // Clear existing demo data cleanly if re-seeding
  await prisma.activityLog.deleteMany({});
  await prisma.testimonial.deleteMany({});
  await prisma.mediaItem.deleteMany({});
  await prisma.galleryAlbum.deleteMany({});
  await prisma.announcement.deleteMany({});
  await prisma.studentProgress.deleteMany({});
  await prisma.eventParticipant.deleteMany({});
  await prisma.eventInstructor.deleteMany({});
  await prisma.event.deleteMany({});
  await prisma.enquiry.deleteMany({});
  await prisma.classSession.deleteMany({});
  await prisma.attendance.deleteMany({});
  await prisma.user.deleteMany({});
  await prisma.student.deleteMany({});
  await prisma.batch.deleteMany({});
  await prisma.instructor.deleteMany({});

  await prisma.studioSettings.upsert({
    where: { id: "default" },
    update: {
      studioName: "Sparkle Dance Studio, Nelamangala",
    },
    create: {
      id: "default",
      studioName: "Sparkle Dance Studio, Nelamangala",
      tagline: "Precision Movement, Expressive Artistry & Structured Training",
      email: "hello@danceflowpro.studio",
      phone: "+91 98450 12345",
      address: "Main Road, Nelamangala, Bengaluru Rural, Karnataka 562123",
      hours: "Mon - Sat: 7:00 AM - 9:00 PM | Sun: 9:00 AM - 4:00 PM",
      allowInstructorViewParentContact: true,
      allowInstructorEditPastAttendance: true,
      allowInstructorManageEvents: true,
    },
  });

  // 1. Instructors
  const instructors = await Promise.all([
    prisma.instructor.create({
      data: {
        instructorCode: "DFI-2026-001",
        fullName: "Elena Vance",
        email: "elena@danceflowpro.com",
        phone: "+1 (512) 555-0141",
        specialization: "Contemporary & Classical Ballet",
        experienceYears: 11,
        qualifications: "BFA in Dance Performance, Juilliard Conservatory",
        certificates: "RAD Registered Teacher, Progressive Ballet Technique",
        joiningDate: monthsAgo(28),
        availableDays: "Mon,Tue,Wed,Thu,Fri",
        workingSchedule: "4:00 PM - 8:30 PM",
        bio: "Former principal contemporary soloist specializing in floorwork, neoclassical technique, and expressive stage artistry.",
        status: "ACTIVE",
        isDemo: true,
      },
    }),
    prisma.instructor.create({
      data: {
        instructorCode: "DFI-2026-002",
        fullName: "Aarav Mehta",
        email: "aarav@danceflowpro.com",
        phone: "+1 (512) 555-0142",
        specialization: "Kathak & Bollywood Fusion",
        experienceYears: 9,
        qualifications: "Sangeet Visharad in Kathak, Performing Arts Fellowship",
        certificates: "Classical Rhythm Pedagogy Certification",
        joiningDate: monthsAgo(22),
        availableDays: "Mon,Wed,Fri,Sat",
        workingSchedule: "5:00 PM - 9:00 PM",
        bio: "Master of Lucknow Gharana Kathak footwork and high-energy theatrical Bollywood fusion choreography.",
        status: "ACTIVE",
        isDemo: true,
      },
    }),
    prisma.instructor.create({
      data: {
        instructorCode: "DFI-2026-003",
        fullName: "Marcus Cole",
        email: "marcus@danceflowpro.com",
        phone: "+1 (512) 555-0143",
        specialization: "Hip-Hop & Breaking",
        experienceYears: 8,
        qualifications: "National Street Dance Choreographer & Battle Judge",
        certificates: "Youth Athletics & Safe Movement Certified",
        joiningDate: monthsAgo(18),
        availableDays: "Tue,Thu,Sat,Sun",
        workingSchedule: "4:30 PM - 8:30 PM",
        bio: "Commercial choreographer and street styles coach focused on grooves, isolations, and competition crew precision.",
        status: "ACTIVE",
        isDemo: true,
      },
    }),
    prisma.instructor.create({
      data: {
        instructorCode: "DFI-2026-004",
        fullName: "Sofia Morales",
        email: "sofia@danceflowpro.com",
        phone: "+1 (512) 555-0144",
        specialization: "Salsa & Latin",
        experienceYears: 7,
        qualifications: "International Latin Dance Championship Finalist",
        certificates: "Latin Partnerwork & Musicality Coaching",
        joiningDate: monthsAgo(14),
        availableDays: "Thu,Fri,Sat,Sun",
        workingSchedule: "6:00 PM - 9:30 PM",
        bio: "Brings vibrant Cuban and LA-style salsa musicality, lead-follow connection, and stage charisma.",
        status: "ACTIVE",
        isDemo: true,
      },
    }),
    prisma.instructor.create({
      data: {
        instructorCode: "DFI-2026-005",
        fullName: "Priya Nair",
        email: "priya@danceflowpro.com",
        phone: "+1 (512) 555-0145",
        specialization: "Bharatanatyam",
        experienceYears: 12,
        qualifications: "Kalakshetra Diploma in Bharatanatyam",
        certificates: "Classical Abhinaya & Nattuvangam Specialist",
        joiningDate: monthsAgo(30),
        availableDays: "Sat,Sun",
        workingSchedule: "9:30 AM - 1:30 PM",
        bio: "Dedicated classical educator currently on sabbatical leave for international workshop touring.",
        status: "INACTIVE",
        isDemo: true,
      },
    }),
  ]);

  const [elena, aarav, marcus, sofia, priya] = instructors;

  // 2. Batches
  const batches = await Promise.all([
    prisma.batch.create({
      data: {
        batchCode: "DFB-001",
        name: "Contemporary Foundations",
        danceStyle: "Contemporary",
        level: "BEGINNER",
        instructorId: elena.id,
        classDays: "Mon, Wed, Fri",
        startTime: "17:00",
        endTime: "18:00",
        room: "Studio A",
        maxCapacity: 18,
        description: "Core contemporary alignment, breath-led floorwork, and fluid phrase building.",
        status: "ACTIVE",
        isDemo: true,
      },
    }),
    prisma.batch.create({
      data: {
        batchCode: "DFB-002",
        name: "Urban Hip-Hop Crew",
        danceStyle: "Hip-Hop",
        level: "INTERMEDIATE",
        instructorId: marcus.id,
        classDays: "Tue, Thu, Sat",
        startTime: "18:00",
        endTime: "19:30",
        room: "Studio B",
        maxCapacity: 20,
        description: "Dynamic choreography, grooves, textures, and stage formation training.",
        status: "ACTIVE",
        isDemo: true,
      },
    }),
    prisma.batch.create({
      data: {
        batchCode: "DFB-003",
        name: "Classical Ballet Ensemble",
        danceStyle: "Ballet",
        level: "ADVANCED",
        instructorId: elena.id,
        classDays: "Tue, Thu",
        startTime: "16:30",
        endTime: "18:00",
        room: "Studio A",
        maxCapacity: 14,
        description: "Classical barre, center adagio, allegro precision, and repertoire.",
        status: "ACTIVE",
        isDemo: true,
      },
    }),
    prisma.batch.create({
      data: {
        batchCode: "DFB-004",
        name: "Kathak & Fusion Rhythm",
        danceStyle: "Kathak",
        level: "INTERMEDIATE",
        instructorId: aarav.id,
        classDays: "Mon, Wed, Sat",
        startTime: "18:15",
        endTime: "19:15",
        room: "Studio C",
        maxCapacity: 16,
        description: "Tatkar footwork, chakkars, abhinaya storytelling, and contemporary fusion.",
        status: "ACTIVE",
        isDemo: true,
      },
    }),
    prisma.batch.create({
      data: {
        batchCode: "DFB-005",
        name: "Salsa & Latin Social",
        danceStyle: "Salsa & Latin",
        level: "ALL_LEVELS",
        instructorId: sofia.id,
        classDays: "Fri, Sun",
        startTime: "19:00",
        endTime: "20:15",
        room: "Studio B",
        maxCapacity: 22,
        description: "Energetic partnerwork, shines, rhythm drills, and social floor confidence.",
        status: "ACTIVE",
        isDemo: true,
      },
    }),
    prisma.batch.create({
      data: {
        batchCode: "DFB-006",
        name: "Junior Bharatanatyam",
        danceStyle: "Bharatanatyam",
        level: "BEGINNER",
        instructorId: priya.id,
        classDays: "Sat, Sun",
        startTime: "10:00",
        endTime: "11:30",
        room: "Studio C",
        maxCapacity: 15,
        description: "Traditional adavus, mudras, and rhythmic posture fundamentals for young learners.",
        status: "PAUSED",
        isDemo: true,
      },
    }),
  ]);

  const [bContemp, bHipHop, bBallet, bKathak, bSalsa, bBharata] = batches;

  // 3. Students (18 realistic records with varied admission dates & upcoming birthdays)
  const studentSeeds = [
    {
      code: "DFS-2026-0001",
      fullName: "Maya Lin",
      dob: upcomingBirthdayDob(3, 14),
      gender: "Female",
      parentName: "Grace Lin",
      parentContact: "+1 (512) 555-0201",
      email: "maya.lin@example.com",
      address: "118 Oakridge Lane, Austin, TX",
      emergencyContact: "+1 (512) 555-0299",
      admissionDate: monthsAgo(5, 8),
      danceStyle: "Contemporary",
      batchId: bContemp.id,
      instructorId: elena.id,
      level: "INTERMEDIATE",
      status: "ACTIVE",
      notes: "Strong lyrical phrasing; preparing solo piece for Winter Showcase.",
    },
    {
      code: "DFS-2026-0002",
      fullName: "Leo Ramirez",
      dob: upcomingBirthdayDob(9, 16),
      gender: "Male",
      parentName: "Carlos Ramirez",
      parentContact: "+1 (512) 555-0202",
      email: "leo.r@example.com",
      address: "420 South Congress Ave, Austin, TX",
      emergencyContact: "+1 (512) 555-0298",
      admissionDate: monthsAgo(4, 15),
      danceStyle: "Hip-Hop",
      batchId: bHipHop.id,
      instructorId: marcus.id,
      level: "INTERMEDIATE",
      status: "ACTIVE",
      notes: "Captain of the Urban Crew formation.",
    },
    {
      code: "DFS-2026-0003",
      fullName: "Ananya Iyer",
      dob: upcomingBirthdayDob(18, 13),
      gender: "Female",
      parentName: "Vikram Iyer",
      parentContact: "+1 (512) 555-0203",
      email: "ananya.i@example.com",
      address: "89 Cedar Creek Rd, Austin, TX",
      emergencyContact: "+1 (512) 555-0297",
      admissionDate: monthsAgo(5, 20),
      danceStyle: "Kathak",
      batchId: bKathak.id,
      instructorId: aarav.id,
      level: "INTERMEDIATE",
      status: "ACTIVE",
      notes: "Excellent rhythmic clarity in teentaal.",
    },
    {
      code: "DFS-2026-0004",
      fullName: "Chloe Bennett",
      dob: new Date(2009, 3, 14),
      gender: "Female",
      parentName: "Laura Bennett",
      parentContact: "+1 (512) 555-0204",
      email: "chloe.b@example.com",
      address: "712 Barton Springs, Austin, TX",
      emergencyContact: "+1 (512) 555-0296",
      admissionDate: monthsAgo(3, 5),
      danceStyle: "Ballet",
      batchId: bBallet.id,
      instructorId: elena.id,
      level: "ADVANCED",
      status: "ACTIVE",
      notes: "Pointe work assessment passed with distinction.",
    },
    {
      code: "DFS-2026-0005",
      fullName: "Noah Patel",
      dob: new Date(2011, 7, 22),
      gender: "Male",
      parentName: "Rohan Patel",
      parentContact: "+1 (512) 555-0205",
      email: "noah.p@example.com",
      address: "234 Westlake Hills, Austin, TX",
      emergencyContact: "+1 (512) 555-0295",
      admissionDate: monthsAgo(2, 10),
      danceStyle: "Hip-Hop",
      batchId: bHipHop.id,
      instructorId: marcus.id,
      level: "BEGINNER",
      status: "ACTIVE",
      notes: "Rapid improvement in footwork and musical timing.",
    },
    {
      code: "DFS-2026-0006",
      fullName: "Zara Al-Mansoor",
      dob: new Date(2007, 10, 4),
      gender: "Female",
      parentName: "Nadia Al-Mansoor",
      parentContact: "+1 (512) 555-0206",
      email: "zara.m@example.com",
      address: "550 Mueller Blvd, Austin, TX",
      emergencyContact: "+1 (512) 555-0294",
      admissionDate: monthsAgo(1, 18),
      danceStyle: "Contemporary",
      batchId: bContemp.id,
      instructorId: elena.id,
      level: "BEGINNER",
      status: "ACTIVE",
      notes: "Transferred from recreational program.",
    },
    {
      code: "DFS-2026-0007",
      fullName: "Ethan Brooks",
      dob: new Date(2004, 1, 19),
      gender: "Male",
      parentName: "Self (Adult)",
      parentContact: "+1 (512) 555-0207",
      email: "ethan.brooks@example.com",
      address: "901 Domain Dr, Austin, TX",
      emergencyContact: "+1 (512) 555-0293",
      admissionDate: monthsAgo(0, 3),
      danceStyle: "Salsa & Latin",
      batchId: bSalsa.id,
      instructorId: sofia.id,
      level: "BEGINNER",
      status: "ACTIVE",
      notes: "New adult social batch admission this month.",
    },
    {
      code: "DFS-2026-0008",
      fullName: "Aria Chen",
      dob: new Date(2012, 5, 29),
      gender: "Female",
      parentName: "David Chen",
      parentContact: "+1 (512) 555-0208",
      email: "aria.c@example.com",
      address: "312 Zilker Park Way, Austin, TX",
      emergencyContact: "+1 (512) 555-0292",
      admissionDate: monthsAgo(0, 5),
      danceStyle: "Contemporary",
      batchId: bContemp.id,
      instructorId: elena.id,
      level: "BEGINNER",
      status: "ACTIVE",
      notes: "Converted from open house trial.",
    },
    {
      code: "DFS-2026-0009",
      fullName: "Riya Deshmukh",
      dob: new Date(2010, 8, 11),
      gender: "Female",
      parentName: "Sneha Deshmukh",
      parentContact: "+1 (512) 555-0209",
      email: "riya.d@example.com",
      address: "640 Avery Ranch, Austin, TX",
      emergencyContact: "+1 (512) 555-0291",
      admissionDate: monthsAgo(3, 19),
      danceStyle: "Kathak",
      batchId: bKathak.id,
      instructorId: aarav.id,
      level: "INTERMEDIATE",
      status: "ACTIVE",
      notes: "Selected for ensemble duet.",
    },
    {
      code: "DFS-2026-0010",
      fullName: "Lucas Harper",
      dob: new Date(2008, 2, 27),
      gender: "Male",
      parentName: "Hannah Harper",
      parentContact: "+1 (512) 555-0210",
      email: "lucas.h@example.com",
      address: "880 Lamar Blvd, Austin, TX",
      emergencyContact: "+1 (512) 555-0290",
      admissionDate: monthsAgo(2, 24),
      danceStyle: "Hip-Hop",
      batchId: bHipHop.id,
      instructorId: marcus.id,
      level: "ADVANCED",
      status: "ACTIVE",
      notes: "Specializes in popping and choreography transitions.",
    },
    {
      code: "DFS-2026-0011",
      fullName: "Isabella Cruz",
      dob: new Date(2002, 6, 15),
      gender: "Female",
      parentName: "Self (Adult)",
      parentContact: "+1 (512) 555-0211",
      email: "isabella.cruz@example.com",
      address: "104 Rainey St, Austin, TX",
      emergencyContact: "+1 (512) 555-0289",
      admissionDate: monthsAgo(4, 3),
      danceStyle: "Salsa & Latin",
      batchId: bSalsa.id,
      instructorId: sofia.id,
      level: "INTERMEDIATE",
      status: "ACTIVE",
      notes: "Assists beginners during Friday social practice.",
    },
    {
      code: "DFS-2026-0012",
      fullName: "Sienna Wright",
      dob: new Date(2011, 9, 8),
      gender: "Female",
      parentName: "Rachel Wright",
      parentContact: "+1 (512) 555-0212",
      email: "sienna.w@example.com",
      address: "290 Travis Heights, Austin, TX",
      emergencyContact: "+1 (512) 555-0288",
      admissionDate: monthsAgo(1, 7),
      danceStyle: "Ballet",
      batchId: bBallet.id,
      instructorId: elena.id,
      level: "PRE_PROFESSIONAL",
      status: "ACTIVE",
      notes: "Auditioning for summer conservatory intensive.",
    },
    {
      code: "DFS-2026-0013",
      fullName: "Kabir Sharma",
      dob: new Date(2013, 4, 3),
      gender: "Male",
      parentName: "Anil Sharma",
      parentContact: "+1 (512) 555-0213",
      email: "kabir.s@example.com",
      address: "411 Cedar Park, Austin, TX",
      emergencyContact: "+1 (512) 555-0287",
      admissionDate: monthsAgo(0, 2),
      danceStyle: "Kathak",
      batchId: bKathak.id,
      instructorId: aarav.id,
      level: "BEGINNER",
      status: "ACTIVE",
      notes: "Enthusiastic newcomer showing strong posture.",
    },
    {
      code: "DFS-2026-0014",
      fullName: "Elena Rostova",
      dob: new Date(2005, 11, 21),
      gender: "Female",
      parentName: "Viktor Rostov",
      parentContact: "+1 (512) 555-0214",
      email: "elena.r@example.com",
      address: "770 Hyde Park, Austin, TX",
      emergencyContact: "+1 (512) 555-0286",
      admissionDate: monthsAgo(4, 21),
      danceStyle: "Ballet",
      batchId: bBallet.id,
      instructorId: elena.id,
      level: "ADVANCED",
      status: "ACTIVE",
      notes: "Consistent 95%+ attendance across the semester.",
    },
    {
      code: "DFS-2026-0015",
      fullName: "Meera Krishnan",
      dob: new Date(2014, 1, 10),
      gender: "Female",
      parentName: "Lakshmi Krishnan",
      parentContact: "+1 (512) 555-0215",
      email: "meera.k@example.com",
      address: "510 Round Rock Rd, Austin, TX",
      emergencyContact: "+1 (512) 555-0285",
      admissionDate: monthsAgo(5, 11),
      danceStyle: "Bharatanatyam",
      batchId: bBharata.id,
      instructorId: priya.id,
      level: "BEGINNER",
      status: "INACTIVE",
      notes: "Temporarily paused while Junior Bharatanatyam batch resumes.",
    },
    {
      code: "DFS-2026-0016",
      fullName: "Owen Gallagher",
      dob: new Date(2009, 6, 30),
      gender: "Male",
      parentName: "Claire Gallagher",
      parentContact: "+1 (512) 555-0216",
      email: "owen.g@example.com",
      address: "192 East Cesar Chavez, Austin, TX",
      emergencyContact: "+1 (512) 555-0284",
      admissionDate: monthsAgo(3, 27),
      danceStyle: "Hip-Hop",
      batchId: bHipHop.id,
      instructorId: marcus.id,
      level: "INTERMEDIATE",
      status: "INACTIVE",
      notes: "On 4-week academic break; expected back next month.",
    },
    {
      code: "DFS-2025-0089",
      fullName: "Tessa Morgan",
      dob: new Date(2007, 4, 17),
      gender: "Female",
      parentName: "Paul Morgan",
      parentContact: "+1 (512) 555-0217",
      email: "tessa.m@example.com",
      address: "305 Congress Ave, Austin, TX",
      emergencyContact: "+1 (512) 555-0283",
      admissionDate: monthsAgo(11, 4),
      danceStyle: "Contemporary",
      batchId: bContemp.id,
      instructorId: elena.id,
      level: "ADVANCED",
      status: "ARCHIVED",
      notes: "Graduated high school and relocated for university.",
    },
    {
      code: "DFS-2025-0094",
      fullName: "Julian Vance",
      dob: new Date(2003, 9, 12),
      gender: "Male",
      parentName: "Self (Adult)",
      parentContact: "+1 (512) 555-0218",
      email: "julian.v@example.com",
      address: "88 Congress Ave, Austin, TX",
      emergencyContact: "+1 (512) 555-0282",
      admissionDate: monthsAgo(9, 14),
      danceStyle: "Salsa & Latin",
      batchId: bSalsa.id,
      instructorId: sofia.id,
      level: "INTERMEDIATE",
      status: "ARCHIVED",
      notes: "Completed full-year social dance program.",
    },
  ];

  const students = [];
  for (const s of studentSeeds) {
    const created = await prisma.student.create({
      data: {
        studentCode: s.code,
        fullName: s.fullName,
        dateOfBirth: s.dob,
        gender: s.gender,
        parentName: s.parentName,
        parentContact: s.parentContact,
        email: s.email,
        address: s.address,
        emergencyContact: s.emergencyContact,
        admissionDate: s.admissionDate,
        danceStyle: s.danceStyle,
        batchId: s.batchId,
        instructorId: s.instructorId,
        level: s.level,
        status: s.status,
        notes: s.notes,
        isDemo: true,
      },
    });
    students.push(created);
  }

  // 4. Users (Owner, Instructors, Parent/Student)
  const ownerHash = await bcrypt.hash("DanceFlow2026!", 10);
  const instHash = await bcrypt.hash("Instructor2026!", 10);
  const parentHash = await bcrypt.hash("Student2026!", 10);

  const ownerUser = await prisma.user.create({
    data: {
      email: "owner@danceflowpro.com",
      name: "Victoria Sterling",
      passwordHash: ownerHash,
      role: "OWNER",
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      email: "elena@danceflowpro.com",
      name: "Elena Vance",
      passwordHash: instHash,
      role: "INSTRUCTOR",
      instructorId: elena.id,
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      email: "aarav@danceflowpro.com",
      name: "Aarav Mehta",
      passwordHash: instHash,
      role: "INSTRUCTOR",
      instructorId: aarav.id,
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      email: "parent@danceflowpro.com",
      name: "Grace Lin (Parent of Maya Lin)",
      passwordHash: parentHash,
      role: "PARENT_STUDENT",
      studentId: students[0].id,
      isActive: true,
    },
  });

  // 5. Attendance Records (last 10 days + today)
  const activeStudents = students.filter((s) => s.status === "ACTIVE" && s.batchId);
  for (let dayOffset = -9; dayOffset <= 0; dayOffset++) {
    const d = daysFromNow(dayOffset);
    const dk = dateKeyOf(d);
    for (let idx = 0; idx < activeStudents.length; idx++) {
      const stu = activeStudents[idx];
      if (!stu.batchId) continue;
      // Deterministic mix: ~86% Present, ~9% Absent, ~5% Leave
      const mod = (idx + Math.abs(dayOffset) * 3) % 14;
      const status = mod === 0 ? "ABSENT" : mod === 1 ? "LEAVE" : "PRESENT";
      await prisma.attendance.create({
        data: {
          studentId: stu.id,
          batchId: stu.batchId,
          date: d,
          dateKey: dk,
          status,
          remarks:
            status === "LEAVE"
              ? "Prior parent notice received"
              : status === "ABSENT"
                ? "Unnotified absence"
                : null,
          markedByUserId: ownerUser.id,
          isDemo: true,
        },
      });
    }
  }

  // 6. Timetable / ClassSessions (today, tomorrow, week, 1 cancelled, 1 holiday)
  const sessionDefs = [
    {
      title: "Contemporary Foundations",
      batchId: bContemp.id,
      instructorId: elena.id,
      danceStyle: "Contemporary",
      offset: 0,
      startTime: "17:00",
      endTime: "18:00",
      room: "Studio A",
      status: "SCHEDULED",
      isHoliday: false,
      notes: "Focus on spiral turns and floor transitions",
    },
    {
      title: "Urban Hip-Hop Crew",
      batchId: bHipHop.id,
      instructorId: marcus.id,
      danceStyle: "Hip-Hop",
      offset: 0,
      startTime: "18:00",
      endTime: "19:30",
      room: "Studio B",
      status: "SCHEDULED",
      isHoliday: false,
      notes: "Championship showcase blocking",
    },
    {
      title: "Kathak & Fusion Rhythm",
      batchId: bKathak.id,
      instructorId: aarav.id,
      danceStyle: "Kathak",
      offset: 0,
      startTime: "18:15",
      endTime: "19:15",
      room: "Studio C",
      status: "SCHEDULED",
      isHoliday: false,
      notes: "Teentaal 16-beat chakkar sequence",
    },
    {
      title: "Classical Ballet Ensemble",
      batchId: bBallet.id,
      instructorId: elena.id,
      danceStyle: "Ballet",
      offset: 1,
      startTime: "16:30",
      endTime: "18:00",
      room: "Studio A",
      status: "SCHEDULED",
      isHoliday: false,
      notes: "Pointe barre and grand allegro",
    },
    {
      title: "Salsa & Latin Social",
      batchId: bSalsa.id,
      instructorId: sofia.id,
      danceStyle: "Salsa & Latin",
      offset: 1,
      startTime: "19:00",
      endTime: "20:15",
      room: "Studio B",
      status: "SCHEDULED",
      isHoliday: false,
      notes: "Cross-body lead & musicality drills",
    },
    {
      title: "Contemporary Open Rehearsal",
      batchId: bContemp.id,
      instructorId: elena.id,
      danceStyle: "Contemporary",
      offset: 2,
      startTime: "17:00",
      endTime: "18:00",
      room: "Studio A",
      status: "CANCELLED",
      isHoliday: false,
      cancellationReason: "Stage lighting installation in Studio A",
      notes: "Rescheduled to Friday extended session",
    },
    {
      title: "Winter Studio Maintenance Holiday",
      batchId: null,
      instructorId: null,
      danceStyle: "All Styles",
      offset: 5,
      startTime: "09:00",
      endTime: "21:00",
      room: "All Studios",
      status: "HOLIDAY",
      isHoliday: true,
      notes: "All regular classes paused for annual floor resurfacing.",
    },
  ];

  for (const s of sessionDefs) {
    const dt = daysFromNow(s.offset);
    await prisma.classSession.create({
      data: {
        title: s.title,
        batchId: s.batchId,
        instructorId: s.instructorId,
        danceStyle: s.danceStyle,
        sessionDate: dt,
        dateKey: dateKeyOf(dt),
        startTime: s.startTime,
        endTime: s.endTime,
        room: s.room,
        isRecurring: false,
        isHoliday: s.isHoliday,
        status: s.status,
        cancellationReason: s.cancellationReason ?? null,
        notes: s.notes,
        isDemo: true,
      },
    });
  }

  // 7. Enquiries (8 realistic pipeline leads)
  const enquirySeeds = [
    {
      code: "DFE-1001",
      studentName: "Ava Thompson",
      parentName: "Claire Thompson",
      contactNumber: "+1 (512) 555-0301",
      email: "claire.t@example.com",
      age: 11,
      interestedStyle: "Contemporary",
      preferredBatchId: bContemp.id,
      enquiryDate: daysFromNow(-2),
      followUpDate: daysFromNow(0),
      source: "Website",
      notes: "Interested in evening beginner contemporary classes.",
      status: "NEW",
    },
    {
      code: "DFE-1002",
      studentName: "Mateo Rivera",
      parentName: "Elena Rivera",
      contactNumber: "+1 (512) 555-0302",
      email: "rivera.family@example.com",
      age: 13,
      interestedStyle: "Hip-Hop",
      preferredBatchId: bHipHop.id,
      enquiryDate: daysFromNow(-4),
      followUpDate: daysFromNow(1),
      source: "Instagram",
      notes: "Has 1 year of street dance experience.",
      status: "CONTACTED",
    },
    {
      code: "DFE-1003",
      studentName: "Diya Menon",
      parentName: "Suresh Menon",
      contactNumber: "+1 (512) 555-0303",
      email: "suresh.m@example.com",
      age: 10,
      interestedStyle: "Kathak",
      preferredBatchId: bKathak.id,
      enquiryDate: daysFromNow(-6),
      followUpDate: daysFromNow(2),
      source: "Walk-in",
      notes: "Trial class booked for Wednesday 6:15 PM.",
      status: "TRIAL_SCHEDULED",
    },
    {
      code: "DFE-1004",
      studentName: "Liam O'Connor",
      parentName: "Fiona O'Connor",
      contactNumber: "+1 (512) 555-0304",
      email: "fiona.oc@example.com",
      age: 15,
      interestedStyle: "Hip-Hop",
      preferredBatchId: bHipHop.id,
      enquiryDate: daysFromNow(-9),
      followUpDate: daysFromNow(-1),
      source: "Referral",
      notes: "Needs follow-up call after trial session.",
      status: "TRIAL_SCHEDULED",
    },
    {
      code: "DFE-1005",
      studentName: "Aria Chen",
      parentName: "David Chen",
      contactNumber: "+1 (512) 555-0208",
      email: "aria.c@example.com",
      age: 14,
      interestedStyle: "Contemporary",
      preferredBatchId: bContemp.id,
      enquiryDate: daysFromNow(-18),
      followUpDate: daysFromNow(-14),
      source: "Website",
      notes: "Loved the trial class and enrolled.",
      status: "CONVERTED",
      convertedStudentId: students[7].id,
    },
    {
      code: "DFE-1006",
      studentName: "Harper Diaz",
      parentName: "Sofia Diaz",
      contactNumber: "+1 (512) 555-0306",
      email: "sofia.diaz@example.com",
      age: 9,
      interestedStyle: "Ballet",
      preferredBatchId: bBallet.id,
      enquiryDate: daysFromNow(-1),
      followUpDate: daysFromNow(0),
      source: "Free Trial Form",
      notes: "Requested beginner ballet placement assessment.",
      status: "NEW",
    },
    {
      code: "DFE-1007",
      studentName: "Julian Scott",
      parentName: "Self (Adult)",
      contactNumber: "+1 (512) 555-0307",
      email: "julian.s@example.com",
      age: 26,
      interestedStyle: "Salsa & Latin",
      preferredBatchId: bSalsa.id,
      enquiryDate: daysFromNow(-12),
      followUpDate: daysFromNow(-5),
      source: "Google Search",
      notes: "Schedule conflicts with work travel this quarter.",
      status: "NOT_INTERESTED",
    },
  ];

  for (const e of enquirySeeds) {
    await prisma.enquiry.create({
      data: {
        enquiryCode: e.code,
        studentName: e.studentName,
        parentName: e.parentName,
        contactNumber: e.contactNumber,
        email: e.email,
        age: e.age,
        interestedStyle: e.interestedStyle,
        preferredBatchId: e.preferredBatchId,
        enquiryDate: e.enquiryDate,
        followUpDate: e.followUpDate,
        source: e.source,
        notes: e.notes,
        status: e.status,
        convertedStudentId: e.convertedStudentId ?? null,
        isDemo: true,
      },
    });
  }

  // 8. Events & Competitions
  const event1 = await prisma.event.create({
    data: {
      title: "Winter Choreography Gala 2026",
      category: "ANNUAL_FUNCTION",
      eventDate: daysFromNow(16),
      startTime: "18:00",
      endTime: "21:30",
      venue: "Paramount Performing Arts Theater, Austin",
      description:
        "Our flagship annual showcase bringing together all studio ensembles across Contemporary, Ballet, Hip-Hop, Kathak, and Latin styles.",
      scheduleDetails: "4:00 PM Tech Call | 5:30 PM Doors Open | 6:00 PM Curtain",
      coverImageUrl: "/demo-media/contemporary-showcase.svg",
      status: "UPCOMING",
      isPublic: true,
      isDemo: true,
      participants: {
        create: [
          { studentId: students[0].id, role: "Contemporary Soloist" },
          { studentId: students[1].id, role: "Hip-Hop Crew Lead" },
          { studentId: students[2].id, role: "Kathak Ensemble" },
          { studentId: students[3].id, role: "Ballet Principal" },
        ],
      },
      instructors: {
        create: [
          { instructorId: elena.id, role: "Artistic Director" },
          { instructorId: marcus.id, role: "Street Choreography Lead" },
          { instructorId: aarav.id, role: "Classical Ensemble Director" },
        ],
      },
    },
  });

  const event2 = await prisma.event.create({
    data: {
      title: "Texas Youth Dance Championship",
      category: "COMPETITION",
      eventDate: daysFromNow(32),
      startTime: "09:30",
      endTime: "17:00",
      venue: "Austin Convention Center Hall B",
      description:
        "State-level competitive showcase featuring solo, duet, and crew categories.",
      scheduleDetails: "Morning Junior Heats | Afternoon Senior Finals",
      coverImageUrl: "/demo-media/championship-trophy.svg",
      status: "UPCOMING",
      isPublic: true,
      isDemo: true,
      participants: {
        create: [
          { studentId: students[1].id, role: "Senior Crew" },
          { studentId: students[9].id, role: "Senior Crew" },
          { studentId: students[11].id, role: "Classical Solo" },
        ],
      },
      instructors: {
        create: [
          { instructorId: marcus.id, role: "Crew Coach" },
          { instructorId: elena.id, role: "Solo Coach" },
        ],
      },
    },
  });

  const event3 = await prisma.event.create({
    data: {
      title: "Contemporary Floorwork Intensive Workshop",
      category: "WORKSHOP",
      eventDate: daysFromNow(-14),
      startTime: "10:00",
      endTime: "15:00",
      venue: "DanceFlow Pro Studio A",
      description:
        "Full-day intensive focused on momentum mechanics, inversions, and improvisation.",
      scheduleDetails: "10 AM Technique | 1 PM Repertoire Lab",
      results: "18 dancers completed intensive certification",
      achievements: "100% completion certificates awarded",
      coverImageUrl: "/demo-media/ballet-barre.svg",
      status: "COMPLETED",
      isPublic: true,
      isDemo: true,
      participants: {
        create: [
          { studentId: students[0].id, role: "Participant", award: "Merit Certificate" },
          { studentId: students[3].id, role: "Participant", award: "Merit Certificate" },
          { studentId: students[5].id, role: "Participant", award: "Completion Certificate" },
        ],
      },
      instructors: {
        create: [{ instructorId: elena.id, role: "Lead Facilitator" }],
      },
    },
  });

  await prisma.event.create({
    data: {
      title: "Autumn Cultural Rhythm Night",
      category: "CULTURAL_PROGRAMME",
      eventDate: daysFromNow(-42),
      startTime: "18:30",
      endTime: "21:00",
      venue: "Zilker Hillside Pavilion",
      description: "Community cultural evening celebrating classical and folk movement traditions.",
      results: "Audience of 320+ families and community guests",
      achievements: "Best Ensemble Presentation Recognition",
      coverImageUrl: "/demo-media/kathak-rhythm.svg",
      status: "COMPLETED",
      isPublic: true,
      isDemo: true,
      participants: {
        create: [
          { studentId: students[2].id, role: "Lead Kathak Performer", award: "Excellence Award" },
          { studentId: students[8].id, role: "Duet Performer", award: "Excellence Award" },
        ],
      },
      instructors: {
        create: [{ instructorId: aarav.id, role: "Choreographer" }],
      },
    },
  });

  // 9. Student Progress Records
  const progressSeeds = [
    {
      studentId: students[0].id,
      instructorId: elena.id,
      recordMonth: "2026-10",
      skillLevel: "INTERMEDIATE",
      techniquesLearned: "Spiral turns, shoulder rolls, breath suspension",
      performanceScore: 84,
      rhythmScore: 86,
      postureScore: 82,
      expressionScore: 88,
      trainingProgress: "Consistent floorwork control and transitions.",
      competitionParticipation: "Selected for Winter Gala solo",
      achievements: "Merit Certificate - Floorwork Intensive",
      observations: "Shows strong artistic maturity in phrasing.",
      areasForImprovement: "Extend core stability during fast turns.",
    },
    {
      studentId: students[0].id,
      instructorId: elena.id,
      recordMonth: "2026-11",
      skillLevel: "INTERMEDIATE",
      techniquesLearned: "Dynamic inversions, off-balance extensions, stage projection",
      performanceScore: 91,
      rhythmScore: 90,
      postureScore: 89,
      expressionScore: 94,
      trainingProgress: "Significant leap in balance and musical phrasing.",
      competitionParticipation: "Winter Choreography Gala Soloist",
      achievements: "Top Performer of the Month - Contemporary",
      observations: "Ready to explore advanced contemporary repertoire.",
      areasForImprovement: "Maintain ankle alignment on landings.",
    },
    {
      studentId: students[1].id,
      instructorId: marcus.id,
      recordMonth: "2026-11",
      skillLevel: "INTERMEDIATE",
      techniquesLearned: "Arm waves, chest isolations, syncopated footwork",
      performanceScore: 89,
      rhythmScore: 93,
      postureScore: 85,
      expressionScore: 90,
      trainingProgress: "Leading section cues cleanly for crew formations.",
      competitionParticipation: "Texas Youth Dance Championship Crew",
      achievements: "Crew Captain Appointment",
      observations: "Sharp musicality and strong stage leadership.",
      areasForImprovement: "Clean up level changes in rapid 8-counts.",
    },
    {
      studentId: students[2].id,
      instructorId: aarav.id,
      recordMonth: "2026-11",
      skillLevel: "INTERMEDIATE",
      techniquesLearned: "Drut laya tatkar, 9-chakkar combinations, gat bhav",
      performanceScore: 92,
      rhythmScore: 95,
      postureScore: 90,
      expressionScore: 91,
      trainingProgress: "Mastered complex tihai endings on sam.",
      competitionParticipation: "Autumn Cultural Rhythm Night",
      achievements: "Excellence Award - Classical Presentation",
      observations: "Impeccable taal accuracy and expressive gaze.",
      areasForImprovement: "Continue building stamina for 15-minute recitals.",
    },
    {
      studentId: students[3].id,
      instructorId: elena.id,
      recordMonth: "2026-11",
      skillLevel: "ADVANCED",
      techniquesLearned: "Fouette preparation, grand jete, adagio extensions",
      performanceScore: 94,
      rhythmScore: 91,
      postureScore: 96,
      expressionScore: 92,
      trainingProgress: "Strong classical line and turnout consistency.",
      competitionParticipation: "Winter Choreography Gala Principal",
      achievements: "Pointe Assessment Distinction",
      observations: "Model discipline during barre and center work.",
      areasForImprovement: "Soften upper-body port de bras transitions.",
    },
  ];

  for (const p of progressSeeds) {
    await prisma.studentProgress.create({
      data: { ...p, isDemo: true },
    });
  }

  // 10. Announcements
  await prisma.announcement.createMany({
    data: [
      {
        title: "Winter Choreography Gala Dress Rehearsal Schedule",
        content:
          "Mandatory costume & lighting dress rehearsal for all performing batches is scheduled for next Saturday from 2:00 PM to 6:00 PM in Studio A.",
        category: "EVENT",
        targetGroup: "ALL",
        pinned: true,
        channels: "PORTAL,EMAIL",
        createdById: ownerUser.id,
        isDemo: true,
      },
      {
        title: "Studio Floor Maintenance Holiday Notice",
        content:
          "All studio rooms will remain closed for annual sprung-floor resurfacing in 5 days. Missed sessions will be adjusted in the weekend schedule.",
        category: "HOLIDAY",
        targetGroup: "ALL",
        pinned: true,
        channels: "PORTAL,EMAIL,WHATSAPP",
        createdById: ownerUser.id,
        isDemo: true,
      },
      {
        title: "Urban Hip-Hop Crew Extra Championship Practice",
        content:
          "Marcus Cole has added an optional 45-minute formation drill after Thursday class for Texas Championship crew members.",
        category: "PRACTICE",
        targetGroup: "SPECIFIC_BATCH",
        targetBatchId: bHipHop.id,
        pinned: false,
        channels: "PORTAL",
        createdById: ownerUser.id,
        isDemo: true,
      },
      {
        title: "Parent & Guardian Mid-Term Progress Briefing",
        content:
          "Individual progress evaluations for November are now published. Parents may review observations or schedule a 10-minute faculty check-in.",
        category: "PARENT_MEETING",
        targetGroup: "STUDENTS_PARENTS",
        pinned: false,
        channels: "PORTAL,EMAIL",
        createdById: ownerUser.id,
        isDemo: true,
      },
    ],
  });

  // 11. Gallery Albums & Media
  const album1 = await prisma.galleryAlbum.create({
    data: {
      title: "Winter Gala Rehearsals 2026",
      description: "Behind-the-scenes studio snapshots and stage blocking highlights.",
      eventId: event1.id,
      batchId: bContemp.id,
      coverUrl: "/demo-media/contemporary-showcase.svg",
      isPublic: true,
      isDemo: true,
    },
  });

  const album2 = await prisma.galleryAlbum.create({
    data: {
      title: "Street & Latin Studio Sessions",
      description: "High-energy Hip-Hop cyphers and Salsa social nights.",
      eventId: event2.id,
      batchId: bHipHop.id,
      coverUrl: "/demo-media/hiphop-cypher.svg",
      isPublic: true,
      isDemo: true,
    },
  });

  await prisma.mediaItem.createMany({
    data: [
      {
        title: "Contemporary Ensemble Lift",
        caption: "Studio A evening rehearsal with Elena Vance",
        mediaType: "IMAGE",
        fileUrl: "/demo-media/contemporary-showcase.svg",
        fileName: "contemporary-showcase.svg",
        mimeType: "image/svg+xml",
        fileSize: 1240,
        albumId: album1.id,
        eventId: event1.id,
        batchId: bContemp.id,
        showOnPublicSite: true,
        isDemo: true,
      },
      {
        title: "Urban Crew Cypher Night",
        caption: "Freestyle circle led by Marcus Cole",
        mediaType: "IMAGE",
        fileUrl: "/demo-media/hiphop-cypher.svg",
        fileName: "hiphop-cypher.svg",
        mimeType: "image/svg+xml",
        fileSize: 1240,
        albumId: album2.id,
        eventId: event2.id,
        batchId: bHipHop.id,
        showOnPublicSite: true,
        isDemo: true,
      },
      {
        title: "Classical Ballet Alignment",
        caption: "Advanced pointe work and barre precision",
        mediaType: "IMAGE",
        fileUrl: "/demo-media/ballet-barre.svg",
        fileName: "ballet-barre.svg",
        mimeType: "image/svg+xml",
        fileSize: 1240,
        albumId: album1.id,
        eventId: event3.id,
        batchId: bBallet.id,
        showOnPublicSite: true,
        isDemo: true,
      },
      {
        title: "Kathak Taal Recital",
        caption: "Rhythmic footwork showcase by Aarav's ensemble",
        mediaType: "IMAGE",
        fileUrl: "/demo-media/kathak-rhythm.svg",
        fileName: "kathak-rhythm.svg",
        mimeType: "image/svg+xml",
        fileSize: 1240,
        albumId: album1.id,
        batchId: bKathak.id,
        showOnPublicSite: true,
        isDemo: true,
      },
      {
        title: "Salsa Partnerwork Social",
        caption: "Friday evening social floor warm-up",
        mediaType: "IMAGE",
        fileUrl: "/demo-media/salsa-social.svg",
        fileName: "salsa-social.svg",
        mimeType: "image/svg+xml",
        fileSize: 1240,
        albumId: album2.id,
        batchId: bSalsa.id,
        showOnPublicSite: true,
        isDemo: true,
      },
      {
        title: "Championship Finals Preparation",
        caption: "Award-winning ensemble choreography formation",
        mediaType: "IMAGE",
        fileUrl: "/demo-media/championship-trophy.svg",
        fileName: "championship-trophy.svg",
        mimeType: "image/svg+xml",
        fileSize: 1240,
        albumId: album2.id,
        eventId: event2.id,
        batchId: bHipHop.id,
        showOnPublicSite: true,
        isDemo: true,
      },
    ],
  });

  // 12. Testimonials
  await prisma.testimonial.createMany({
    data: [
      {
        authorName: "Grace Lin",
        authorRole: "Parent of Contemporary Student",
        quote:
          "DanceFlow Pro Studio transformed Maya's confidence and posture. The monthly progress reports and transparent schedules keep our family effortlessly informed.",
        rating: 5,
        isPublic: true,
        isDemo: true,
      },
      {
        authorName: "Carlos Ramirez",
        authorRole: "Parent of Hip-Hop Crew Member",
        quote:
          "Marcus and the faculty balance high-level choreography with genuine mentorship. Leo looks forward to every single rehearsal.",
        rating: 5,
        isPublic: true,
        isDemo: true,
      },
      {
        authorName: "Isabella Cruz",
        authorRole: "Adult Salsa & Latin Student",
        quote:
          "Walking into Sofia's Friday class is the highlight of my week. Welcoming community, structured technique, and zero intimidation.",
        rating: 5,
        isPublic: true,
        isDemo: true,
      },
      {
        authorName: "Vikram Iyer",
        authorRole: "Parent of Kathak Student",
        quote:
          "The respect for classical foundations paired with modern studio organization is unmatched in Austin.",
        rating: 5,
        isPublic: true,
        isDemo: true,
      },
    ],
  });

  // 13. Activity Logs
  await prisma.activityLog.createMany({
    data: [
      {
        userId: ownerUser.id,
        actorName: "Victoria Sterling",
        action: "CREATE",
        entityType: "Student",
        entityId: students[6].id,
        entityLabel: "Ethan Brooks (DFS-2026-0007)",
        details: "Admitted to Salsa & Latin Social batch",
      },
      {
        userId: ownerUser.id,
        actorName: "Victoria Sterling",
        action: "CONVERT",
        entityType: "Enquiry",
        entityLabel: "Aria Chen (DFE-1005)",
        details: "Converted enquiry into student DFS-2026-0008",
      },
      {
        userId: ownerUser.id,
        actorName: "Victoria Sterling",
        action: "CREATE",
        entityType: "Announcement",
        entityLabel: "Winter Choreography Gala Dress Rehearsal Schedule",
        details: "Published announcement to ALL users",
      },
      {
        userId: ownerUser.id,
        actorName: "Victoria Sterling",
        action: "UPDATE",
        entityType: "ClassSession",
        entityLabel: "Contemporary Open Rehearsal",
        details: "Marked session as CANCELLED due to lighting installation",
      },
    ],
  });

  console.log("DanceFlow Pro database seeded successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
