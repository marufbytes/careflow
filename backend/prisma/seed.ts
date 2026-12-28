/**
 * CareFlow database seed script.
 *
 * Idempotent: safe to run multiple times. Uses `upsert` on unique keys
 * (User.email, Doctor.userId, TimeSlot[doctorId, startTime]) and a
 * find-or-create pattern for Branch (whose `name` is not unique in the schema).
 *
 * Run with: npx prisma db seed
 */
import { PrismaClient, Role, Branch } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Password123!';
const SLOT_DURATION_MINUTES = 30;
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
] as const;

type BranchName = (typeof BRANCHES)[number]['name'];

const USERS: Array<{
  email: string;
  fullName: string;
  role: Role;
  doctor?: { specialization: string; branch: BranchName };
}> = [
  { email: 'admin@careflow.com', fullName: 'CareFlow Admin', role: Role.ADMIN },
  {
    email: 'dr.rahman@careflow.com',
    fullName: 'Dr. Ahsanur Rahman',
    role: Role.DOCTOR,
    doctor: { specialization: 'Cardiology', branch: 'Dhanmondi Branch' },
  },
  {
    email: 'dr.sultana@careflow.com',
    fullName: 'Dr. Nusrat Sultana',
    role: Role.DOCTOR,
    doctor: { specialization: 'Internal Medicine', branch: 'Uttara Branch' },
  },
  {
    email: 'patient1@careflow.com',
    fullName: 'Tanvir Hossain',
    role: Role.PATIENT,
  },
  {
    email: 'patient2@careflow.com',
    fullName: 'Farhana Akter',
    role: Role.PATIENT,
  },
];

// Slot start times (Dhaka local, HH:mm) per doctor, per day. 3 per doctor/day.
const SLOT_TIMES: Record<string, string[]> = {
  'dr.rahman@careflow.com': ['09:00', '09:30', '10:00'],
  'dr.sultana@careflow.com': ['14:00', '14:30', '15:00'],
};

/** Returns the calendar date (YYYY-MM-DD) in Dhaka, offset by `dayOffset` days. */
function dhakaDate(dayOffset: number): string {
  const now = new Date(Date.now() + dayOffset * 24 * 60 * 60 * 1000);
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

async function findOrCreateBranch(
  name: string,
  address: string,
): Promise<Branch> {
  const existing = await prisma.branch.findFirst({ where: { name } });
  if (existing) {
    return prisma.branch.update({
      where: { id: existing.id },
      data: { address },
    });
  }
  return prisma.branch.create({ data: { name, address } });
}

async function main(): Promise<void> {
  console.log('🌱 Seeding CareFlow database...');

  // 1. Branches
  const branchByName = new Map<string, Branch>();
  for (const b of BRANCHES) {
    branchByName.set(b.name, await findOrCreateBranch(b.name, b.address));
  }
  console.log(`  ✔ Branches: ${branchByName.size}`);

  // 2. Users (+ Doctor profiles)
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const doctorIdByEmail = new Map<
    string,
    { doctorId: string; branchId: string }
  >();

  for (const u of USERS) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { fullName: u.fullName, role: u.role, passwordHash },
      create: {
        email: u.email,
        fullName: u.fullName,
        role: u.role,
        passwordHash,
      },
    });

    if (u.doctor) {
      const branch = branchByName.get(u.doctor.branch)!;
      const doctor = await prisma.doctor.upsert({
        where: { userId: user.id },
        update: {
          specialization: u.doctor.specialization,
          branchId: branch.id,
        },
        create: {
          userId: user.id,
          specialization: u.doctor.specialization,
          branchId: branch.id,
        },
      });
      doctorIdByEmail.set(u.email, {
        doctorId: doctor.id,
        branchId: branch.id,
      });
    }
  }
  console.log(`  ✔ Users: ${USERS.length} (doctors: ${doctorIdByEmail.size})`);

  // 3. Time slots: today + tomorrow, 30 min each
  let slotCount = 0;
  for (const dayOffset of [0, 1]) {
    const date = dhakaDate(dayOffset);
    for (const [email, times] of Object.entries(SLOT_TIMES)) {
      const { doctorId, branchId } = doctorIdByEmail.get(email)!;
      for (const time of times) {
        const startTime = new Date(`${date}T${time}:00${DHAKA_UTC_OFFSET}`);
        const endTime = new Date(
          startTime.getTime() + SLOT_DURATION_MINUTES * 60 * 1000,
        );
        await prisma.timeSlot.upsert({
          where: { doctorId_startTime: { doctorId, startTime } },
          // Don't touch isAvailable on re-runs so existing bookings stay consistent.
          update: { endTime, branchId },
          create: { doctorId, branchId, startTime, endTime, isAvailable: true },
        });
        slotCount++;
      }
    }
  }
  console.log(`  ✔ TimeSlots: ${slotCount}`);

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
