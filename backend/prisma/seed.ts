/**
 * CareFlow database seed script.
 *
 * Idempotent & fast: uses bulk `createMany({ skipDuplicates: true })` so it
 * completes in a handful of queries without hitting Neon timeouts.
 * Assigns non-overlapping roomNumber + scheduleStartTime/scheduleEndTime per branch
 * and generates today's TimeSlots strictly within each doctor's working hours.
 *
 * Run with: npx prisma db seed
 */
import { Branch, DoctorApprovalStatus, PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Password123!';
const SLOT_DURATION_MINUTES = 15;
// All demo schedules are expressed in Bangladesh Standard Time (UTC+06:00).
const DHAKA_UTC_OFFSET = '+06:00';

const BRANCHES = [
  {
    name: 'Dhanmondi Branch',
    address: 'House 48, Road 9/A, Dhanmondi R/A, Dhaka 1209, Bangladesh',
  },
  {
    name: 'Uttara Branch',
    address:
      'House 12, Road 7, Sector 4, Uttara Model Town, Dhaka 1230, Bangladesh',
  },
  {
    name: 'Banani Branch',
    address: 'House 74, Road 11, Block F, Banani, Dhaka 1213, Bangladesh',
  },
  {
    name: 'Gulshan Branch',
    address: 'Plot 23, Road 45, Gulshan 2, Dhaka 1212, Bangladesh',
  },
  {
    name: 'Mirpur Branch',
    address: 'Plot 15, Main Road, Section 10, Mirpur, Dhaka 1216, Bangladesh',
  },
  {
    name: 'Mohammadpur Branch',
    address: 'House 19, Tajmahal Road, Mohammadpur, Dhaka 1207, Bangladesh',
  },
  {
    name: 'Bashundhara Branch',
    address:
      'Plot 310, Road 5, Block C, Bashundhara R/A, Dhaka 1229, Bangladesh',
  },
] as const;

type BranchName = (typeof BRANCHES)[number]['name'];

type Specialization =
  | 'Cardiology'
  | 'Dermatology'
  | 'Medicine'
  | 'Pediatrics'
  | 'Orthopedics'
  | 'Neurology'
  | 'ENT'
  | 'Gynecology';

const BASE_USERS: Array<{
  email: string;
  fullName: string;
  role: Role;
  age?: number;
}> = [
  { email: 'owner@careflow.com', fullName: 'CareFlow Owner', role: Role.OWNER },
  {
    email: 'patient1@careflow.com',
    fullName: 'Tanvir Hossain',
    role: Role.PATIENT,
    age: 26,
  },
  {
    email: 'patient2@careflow.com',
    fullName: 'Farhana Akter',
    role: Role.PATIENT,
    age: 34,
  },
];

interface DoctorSeed {
  email: string;
  fullName: string;
  branch: BranchName;
  specialization: Specialization;
}

const DOCTORS: DoctorSeed[] = [
  // ── Dhanmondi Branch (15 doctors across all 8 specializations) ──
  {
    email: 'dr.rahman@careflow.com',
    fullName: 'Dr. Ahsanur Rahman',
    branch: 'Dhanmondi Branch',
    specialization: 'Cardiology',
  },
  {
    email: 'dr.kamrul.dhanmondi@careflow.com',
    fullName: 'Dr. Kamrul Hasan',
    branch: 'Dhanmondi Branch',
    specialization: 'Cardiology',
  },
  {
    email: 'dr.farzana.dhanmondi@careflow.com',
    fullName: 'Dr. Farzana Yasmin',
    branch: 'Dhanmondi Branch',
    specialization: 'Dermatology',
  },
  {
    email: 'dr.mahmud.dhanmondi@careflow.com',
    fullName: 'Dr. Mahmudul Islam',
    branch: 'Dhanmondi Branch',
    specialization: 'Dermatology',
  },
  {
    email: 'dr.rafiq.dhanmondi@careflow.com',
    fullName: 'Dr. Rafiqul Alam',
    branch: 'Dhanmondi Branch',
    specialization: 'Medicine',
  },
  {
    email: 'dr.shirin.dhanmondi@careflow.com',
    fullName: 'Dr. Shirin Akter',
    branch: 'Dhanmondi Branch',
    specialization: 'Medicine',
  },
  {
    email: 'dr.tasnim.dhanmondi@careflow.com',
    fullName: 'Dr. Tasnim Jahan',
    branch: 'Dhanmondi Branch',
    specialization: 'Pediatrics',
  },
  {
    email: 'dr.sohel.dhanmondi@careflow.com',
    fullName: 'Dr. Sohel Rana',
    branch: 'Dhanmondi Branch',
    specialization: 'Pediatrics',
  },
  {
    email: 'dr.jahangir.dhanmondi@careflow.com',
    fullName: 'Dr. Jahangir Kabir',
    branch: 'Dhanmondi Branch',
    specialization: 'Orthopedics',
  },
  {
    email: 'dr.arif.dhanmondi@careflow.com',
    fullName: 'Dr. Arifur Rahman',
    branch: 'Dhanmondi Branch',
    specialization: 'Orthopedics',
  },
  {
    email: 'dr.nazmul.dhanmondi@careflow.com',
    fullName: 'Dr. Nazmul Huda',
    branch: 'Dhanmondi Branch',
    specialization: 'Neurology',
  },
  {
    email: 'dr.samira.dhanmondi@careflow.com',
    fullName: 'Dr. Samira Chowdhury',
    branch: 'Dhanmondi Branch',
    specialization: 'Neurology',
  },
  {
    email: 'dr.tariq.dhanmondi@careflow.com',
    fullName: 'Dr. Tariqul Islam',
    branch: 'Dhanmondi Branch',
    specialization: 'ENT',
  },
  {
    email: 'dr.rubina.dhanmondi@careflow.com',
    fullName: 'Dr. Rubina Parveen',
    branch: 'Dhanmondi Branch',
    specialization: 'ENT',
  },
  {
    email: 'dr.sabina.dhanmondi@careflow.com',
    fullName: 'Dr. Sabina Yeasmin',
    branch: 'Dhanmondi Branch',
    specialization: 'Gynecology',
  },

  // ── Uttara Branch (8 doctors) ──
  {
    email: 'dr.sultana@careflow.com',
    fullName: 'Dr. Nusrat Sultana',
    branch: 'Uttara Branch',
    specialization: 'Medicine',
  },
  {
    email: 'dr.imran.uttara@careflow.com',
    fullName: 'Dr. Imran Hossain',
    branch: 'Uttara Branch',
    specialization: 'Cardiology',
  },
  {
    email: 'dr.maliha.uttara@careflow.com',
    fullName: 'Dr. Maliha Tabassum',
    branch: 'Uttara Branch',
    specialization: 'Dermatology',
  },
  {
    email: 'dr.faisal.uttara@careflow.com',
    fullName: 'Dr. Faisal Ahmed',
    branch: 'Uttara Branch',
    specialization: 'Pediatrics',
  },
  {
    email: 'dr.masud.uttara@careflow.com',
    fullName: 'Dr. Masud Parvez',
    branch: 'Uttara Branch',
    specialization: 'Orthopedics',
  },
  {
    email: 'dr.tanveer.uttara@careflow.com',
    fullName: 'Dr. Tanveer Karim',
    branch: 'Uttara Branch',
    specialization: 'Neurology',
  },
  {
    email: 'dr.humayra.uttara@careflow.com',
    fullName: 'Dr. Humayra Khatun',
    branch: 'Uttara Branch',
    specialization: 'ENT',
  },
  {
    email: 'dr.dilruba.uttara@careflow.com',
    fullName: 'Dr. Dilruba Begum',
    branch: 'Uttara Branch',
    specialization: 'Gynecology',
  },

  // ── Banani Branch (7 doctors) ──
  {
    email: 'dr.saiful.banani@careflow.com',
    fullName: 'Dr. Saiful Islam',
    branch: 'Banani Branch',
    specialization: 'Cardiology',
  },
  {
    email: 'dr.nadia.banani@careflow.com',
    fullName: 'Dr. Nadia Afrin',
    branch: 'Banani Branch',
    specialization: 'Dermatology',
  },
  {
    email: 'dr.habib.banani@careflow.com',
    fullName: 'Dr. Habibur Rahman',
    branch: 'Banani Branch',
    specialization: 'Medicine',
  },
  {
    email: 'dr.sadia.banani@careflow.com',
    fullName: 'Dr. Sadia Rahman',
    branch: 'Banani Branch',
    specialization: 'Pediatrics',
  },
  {
    email: 'dr.ashraf.banani@careflow.com',
    fullName: 'Dr. Ashraful Haque',
    branch: 'Banani Branch',
    specialization: 'Orthopedics',
  },
  {
    email: 'dr.rehana.banani@careflow.com',
    fullName: 'Dr. Rehana Sultana',
    branch: 'Banani Branch',
    specialization: 'Neurology',
  },
  {
    email: 'dr.tanjina.banani@careflow.com',
    fullName: 'Dr. Tanjina Islam',
    branch: 'Banani Branch',
    specialization: 'Gynecology',
  },

  // ── Gulshan Branch (8 doctors) ──
  {
    email: 'dr.zahid.gulshan@careflow.com',
    fullName: 'Dr. Zahidul Haque',
    branch: 'Gulshan Branch',
    specialization: 'Cardiology',
  },
  {
    email: 'dr.lamia.gulshan@careflow.com',
    fullName: 'Dr. Lamia Chowdhury',
    branch: 'Gulshan Branch',
    specialization: 'Dermatology',
  },
  {
    email: 'dr.mizan.gulshan@careflow.com',
    fullName: 'Dr. Mizanur Rahman',
    branch: 'Gulshan Branch',
    specialization: 'Medicine',
  },
  {
    email: 'dr.ishrat.gulshan@careflow.com',
    fullName: 'Dr. Ishrat Jahan',
    branch: 'Gulshan Branch',
    specialization: 'Pediatrics',
  },
  {
    email: 'dr.shafiq.gulshan@careflow.com',
    fullName: 'Dr. Shafiqul Islam',
    branch: 'Gulshan Branch',
    specialization: 'Orthopedics',
  },
  {
    email: 'dr.anwar.gulshan@careflow.com',
    fullName: 'Dr. Anwar Hossain',
    branch: 'Gulshan Branch',
    specialization: 'Neurology',
  },
  {
    email: 'dr.monir.gulshan@careflow.com',
    fullName: 'Dr. Moniruzzaman Khan',
    branch: 'Gulshan Branch',
    specialization: 'ENT',
  },
  {
    email: 'dr.mehreen.gulshan@careflow.com',
    fullName: 'Dr. Mehreen Rahman',
    branch: 'Gulshan Branch',
    specialization: 'Gynecology',
  },

  // ── Mirpur Branch (7 doctors) ──
  {
    email: 'dr.belal.mirpur@careflow.com',
    fullName: 'Dr. Belal Uddin',
    branch: 'Mirpur Branch',
    specialization: 'Cardiology',
  },
  {
    email: 'dr.nafisa.mirpur@careflow.com',
    fullName: 'Dr. Nafisa Anjum',
    branch: 'Mirpur Branch',
    specialization: 'Dermatology',
  },
  {
    email: 'dr.kabir.mirpur@careflow.com',
    fullName: 'Dr. Kabir Hossain',
    branch: 'Mirpur Branch',
    specialization: 'Medicine',
  },
  {
    email: 'dr.rumana.mirpur@careflow.com',
    fullName: 'Dr. Rumana Akter',
    branch: 'Mirpur Branch',
    specialization: 'Pediatrics',
  },
  {
    email: 'dr.rakib.mirpur@careflow.com',
    fullName: 'Dr. Rakibul Hasan',
    branch: 'Mirpur Branch',
    specialization: 'Orthopedics',
  },
  {
    email: 'dr.sajjad.mirpur@careflow.com',
    fullName: 'Dr. Sajjad Hossain',
    branch: 'Mirpur Branch',
    specialization: 'ENT',
  },
  {
    email: 'dr.fatema.mirpur@careflow.com',
    fullName: 'Dr. Fatema Tuz Zohra',
    branch: 'Mirpur Branch',
    specialization: 'Gynecology',
  },

  // ── Mohammadpur Branch (6 doctors) ──
  {
    email: 'dr.mostafa.mohammadpur@careflow.com',
    fullName: 'Dr. Mostafa Kamal',
    branch: 'Mohammadpur Branch',
    specialization: 'Cardiology',
  },
  {
    email: 'dr.sharmin.mohammadpur@careflow.com',
    fullName: 'Dr. Sharmin Nahar',
    branch: 'Mohammadpur Branch',
    specialization: 'Medicine',
  },
  {
    email: 'dr.hasib.mohammadpur@careflow.com',
    fullName: 'Dr. Hasibul Islam',
    branch: 'Mohammadpur Branch',
    specialization: 'Pediatrics',
  },
  {
    email: 'dr.delwar.mohammadpur@careflow.com',
    fullName: 'Dr. Delwar Hossain',
    branch: 'Mohammadpur Branch',
    specialization: 'Orthopedics',
  },
  {
    email: 'dr.sumaiya.mohammadpur@careflow.com',
    fullName: 'Dr. Sumaiya Akter',
    branch: 'Mohammadpur Branch',
    specialization: 'Neurology',
  },
  {
    email: 'dr.khaled.mohammadpur@careflow.com',
    fullName: 'Dr. Khaled Mahmud',
    branch: 'Mohammadpur Branch',
    specialization: 'ENT',
  },

  // ── Bashundhara Branch (6 doctors) ──
  {
    email: 'dr.riad.bashundhara@careflow.com',
    fullName: 'Dr. Riadul Islam',
    branch: 'Bashundhara Branch',
    specialization: 'Cardiology',
  },
  {
    email: 'dr.tabassum.bashundhara@careflow.com',
    fullName: 'Dr. Tabassum Ara',
    branch: 'Bashundhara Branch',
    specialization: 'Dermatology',
  },
  {
    email: 'dr.aminul.bashundhara@careflow.com',
    fullName: 'Dr. Aminul Haque',
    branch: 'Bashundhara Branch',
    specialization: 'Medicine',
  },
  {
    email: 'dr.zakia.bashundhara@careflow.com',
    fullName: 'Dr. Zakia Sultana',
    branch: 'Bashundhara Branch',
    specialization: 'Pediatrics',
  },
  {
    email: 'dr.fardin.bashundhara@careflow.com',
    fullName: 'Dr. Fardin Ahmed',
    branch: 'Bashundhara Branch',
    specialization: 'Neurology',
  },
  {
    email: 'dr.nushrat.bashundhara@careflow.com',
    fullName: 'Dr. Nushrat Jahan',
    branch: 'Bashundhara Branch',
    specialization: 'Gynecology',
  },
];

// Four non-overlapping working-hour shifts per room (each 90 min = 6 x 15-min slots)
const SHIFT_WINDOWS: Array<{ start: string; end: string }> = [
  { start: '09:00', end: '10:30' },
  { start: '11:00', end: '12:30' },
  { start: '14:00', end: '15:30' },
  { start: '16:00', end: '17:30' },
];

/** Returns the calendar date (YYYY-MM-DD) in Dhaka, offset by `dayOffset` days. */
function dhakaDate(dayOffset: number): string {
  const now = new Date(Date.now() + dayOffset * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** Builds Date slots strictly within [startHHMM, endHHMM) for `date` in Dhaka time. */
function buildSlotsForWindow(
  date: string,
  startHHMM: string,
  endHHMM: string,
  durationMinutes: number,
): Array<{ startTime: Date; endTime: Date }> {
  const windowStart = new Date(`${date}T${startHHMM}:00${DHAKA_UTC_OFFSET}`).getTime();
  const windowEnd = new Date(`${date}T${endHHMM}:00${DHAKA_UTC_OFFSET}`).getTime();
  const stepMs = durationMinutes * 60 * 1000;
  const result: Array<{ startTime: Date; endTime: Date }> = [];

  for (let t = windowStart; t + stepMs <= windowEnd; t += stepMs) {
    result.push({
      startTime: new Date(t),
      endTime: new Date(t + stepMs),
    });
  }
  return result;
}

async function main(): Promise<void> {
  console.log('🌱 Seeding CareFlow database...');

  // 1. Branches (find existing by name, bulk-insert missing ones)
  const existingBranches = await prisma.branch.findMany();
  const branchByName = new Map<string, Branch>(
    existingBranches.map((b) => [b.name, b]),
  );

  const missingBranches = BRANCHES.filter((b) => !branchByName.has(b.name));
  if (missingBranches.length > 0) {
    await prisma.branch.createMany({
      data: missingBranches.map((b) => ({ name: b.name, address: b.address })),
    });
    const refreshed = await prisma.branch.findMany();
    for (const b of refreshed) {
      branchByName.set(b.name, b);
    }
  }
  console.log(`  ✔ Branches: ${BRANCHES.length}`);

  // 2. Migrate legacy admin@careflow.com -> owner@careflow.com if needed
  const ownerExists = await prisma.user.findUnique({
    where: { email: 'owner@careflow.com' },
  });
  if (!ownerExists) {
    await prisma.user.updateMany({
      where: { email: 'admin@careflow.com' },
      data: {
        email: 'owner@careflow.com',
        fullName: 'CareFlow Owner',
        role: Role.OWNER,
      },
    });
  }

  // 3. Users (bulk insert all base users + doctor users)
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const allUserSeeds = [
    ...BASE_USERS.map((u) => ({
      email: u.email,
      fullName: u.fullName,
      role: u.role,
      age: u.age ?? null,
      passwordHash,
    })),
    ...DOCTORS.map((d) => ({
      email: d.email,
      fullName: d.fullName,
      role: Role.DOCTOR,
      age: null,
      passwordHash,
    })),
  ];

  await prisma.user.createMany({
    data: allUserSeeds,
    skipDuplicates: true,
  });

  const seededEmails = allUserSeeds.map((u) => u.email);
  const users = await prisma.user.findMany({
    where: { email: { in: seededEmails } },
    select: { id: true, email: true },
  });
  const userIdByEmail = new Map(users.map((u) => [u.email, u.id]));
  console.log(`  ✔ Users: ${users.length}`);

  // 4. Compute clash-free roomNumber + scheduleStartTime/scheduleEndTime per branch
  const countPerBranch = new Map<BranchName, number>();
  const doctorPlans = DOCTORS.map((d) => {
    const idxInBranch = countPerBranch.get(d.branch) ?? 0;
    countPerBranch.set(d.branch, idxInBranch + 1);
    const roomNumber = `Room ${101 + Math.floor(idxInBranch / SHIFT_WINDOWS.length)}`;
    const shift = SHIFT_WINDOWS[idxInBranch % SHIFT_WINDOWS.length];
    return {
      ...d,
      userId: userIdByEmail.get(d.email)!,
      branchId: branchByName.get(d.branch)!.id,
      roomNumber,
      scheduleStartTime: shift.start,
      scheduleEndTime: shift.end,
    };
  });

  // Bulk insert any missing doctors
  await prisma.doctor.createMany({
    data: doctorPlans.map((p) => ({
      userId: p.userId,
      branchId: p.branchId,
      specialization: p.specialization,
      roomNumber: p.roomNumber,
      scheduleStartTime: p.scheduleStartTime,
      scheduleEndTime: p.scheduleEndTime,
      approvalStatus: DoctorApprovalStatus.APPROVED,
      slotDurationMinutes: SLOT_DURATION_MINUTES,
    })),
    skipDuplicates: true,
  });

  // Group updates by (roomNumber, scheduleStartTime, scheduleEndTime) so we update all
  // existing doctors in just ~16 fast updateMany calls instead of 57 individual updates.
  const groups = new Map<
    string,
    { roomNumber: string; start: string; end: string; userIds: string[] }
  >();
  for (const p of doctorPlans) {
    const key = `${p.roomNumber}|${p.scheduleStartTime}|${p.scheduleEndTime}`;
    const group = groups.get(key) ?? {
      roomNumber: p.roomNumber,
      start: p.scheduleStartTime,
      end: p.scheduleEndTime,
      userIds: [],
    };
    group.userIds.push(p.userId);
    groups.set(key, group);
  }

  for (const group of groups.values()) {
    await prisma.doctor.updateMany({
      where: { userId: { in: group.userIds } },
      data: {
        roomNumber: group.roomNumber,
        scheduleStartTime: group.start,
        scheduleEndTime: group.end,
        approvalStatus: DoctorApprovalStatus.APPROVED,
        slotDurationMinutes: SLOT_DURATION_MINUTES,
      },
    });
  }

  const doctorUserIds = doctorPlans.map((p) => p.userId);
  const doctors = await prisma.doctor.findMany({
    where: { userId: { in: doctorUserIds } },
    select: {
      id: true,
      branchId: true,
      scheduleStartTime: true,
      scheduleEndTime: true,
      slotDurationMinutes: true,
    },
  });
  console.log(`  ✔ Doctors: ${doctors.length} (with clash-free rooms & hours)`);

  // 5. Refresh today's unbooked TimeSlots strictly between scheduleStartTime and scheduleEndTime
  const today = dhakaDate(0);
  const dayStart = new Date(`${today}T00:00:00${DHAKA_UTC_OFFSET}`);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

  await prisma.timeSlot.deleteMany({
    where: {
      doctorId: { in: doctors.map((d) => d.id) },
      isAvailable: true,
      startTime: { gte: dayStart, lt: dayEnd },
    },
  });

  const slotCreates: Array<{
    doctorId: string;
    branchId: string;
    startTime: Date;
    endTime: Date;
    isAvailable: boolean;
  }> = [];

  for (const doc of doctors) {
    if (!doc.branchId || !doc.scheduleStartTime || !doc.scheduleEndTime) {
      continue;
    }
    const windows = buildSlotsForWindow(
      today,
      doc.scheduleStartTime,
      doc.scheduleEndTime,
      doc.slotDurationMinutes,
    );
    for (const w of windows) {
      slotCreates.push({
        doctorId: doc.id,
        branchId: doc.branchId,
        startTime: w.startTime,
        endTime: w.endTime,
        isAvailable: true,
      });
    }
  }

  const slotResult = await prisma.timeSlot.createMany({
    data: slotCreates,
    skipDuplicates: true,
  });
  console.log(
    `  ✔ TimeSlots for ${today}: ${slotCreates.length} prepared (${slotResult.count} inserted)`,
  );

  console.log('✅ Seeding complete.');
}

main()
  .catch((err) => {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
