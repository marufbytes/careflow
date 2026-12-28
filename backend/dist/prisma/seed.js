"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt = __importStar(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
const DEMO_PASSWORD = 'Password123!';
const SLOT_DURATION_MINUTES = 30;
const DHAKA_UTC_OFFSET = '+06:00';
const BRANCHES = [
    {
        name: 'Dhanmondi Branch',
        address: 'House 48, Road 9/A, Dhanmondi R/A, Dhaka 1209, Bangladesh',
    },
    {
        name: 'Uttara Branch',
        address: 'House 12, Road 7, Sector 4, Uttara Model Town, Dhaka 1230, Bangladesh',
    },
];
const USERS = [
    { email: 'admin@careflow.com', fullName: 'CareFlow Admin', role: client_1.Role.ADMIN },
    {
        email: 'dr.rahman@careflow.com',
        fullName: 'Dr. Ahsanur Rahman',
        role: client_1.Role.DOCTOR,
        doctor: { specialization: 'Cardiology', branch: 'Dhanmondi Branch' },
    },
    {
        email: 'dr.sultana@careflow.com',
        fullName: 'Dr. Nusrat Sultana',
        role: client_1.Role.DOCTOR,
        doctor: { specialization: 'Internal Medicine', branch: 'Uttara Branch' },
    },
    {
        email: 'patient1@careflow.com',
        fullName: 'Tanvir Hossain',
        role: client_1.Role.PATIENT,
    },
    {
        email: 'patient2@careflow.com',
        fullName: 'Farhana Akter',
        role: client_1.Role.PATIENT,
    },
];
const SLOT_TIMES = {
    'dr.rahman@careflow.com': ['09:00', '09:30', '10:00'],
    'dr.sultana@careflow.com': ['14:00', '14:30', '15:00'],
};
function dhakaDate(dayOffset) {
    const now = new Date(Date.now() + dayOffset * 24 * 60 * 60 * 1000);
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Dhaka',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).format(now);
}
async function findOrCreateBranch(name, address) {
    const existing = await prisma.branch.findFirst({ where: { name } });
    if (existing) {
        return prisma.branch.update({
            where: { id: existing.id },
            data: { address },
        });
    }
    return prisma.branch.create({ data: { name, address } });
}
async function main() {
    console.log('🌱 Seeding CareFlow database...');
    const branchByName = new Map();
    for (const b of BRANCHES) {
        branchByName.set(b.name, await findOrCreateBranch(b.name, b.address));
    }
    console.log(`  ✔ Branches: ${branchByName.size}`);
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const doctorIdByEmail = new Map();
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
            const branch = branchByName.get(u.doctor.branch);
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
    let slotCount = 0;
    for (const dayOffset of [0, 1]) {
        const date = dhakaDate(dayOffset);
        for (const [email, times] of Object.entries(SLOT_TIMES)) {
            const { doctorId, branchId } = doctorIdByEmail.get(email);
            for (const time of times) {
                const startTime = new Date(`${date}T${time}:00${DHAKA_UTC_OFFSET}`);
                const endTime = new Date(startTime.getTime() + SLOT_DURATION_MINUTES * 60 * 1000);
                await prisma.timeSlot.upsert({
                    where: { doctorId_startTime: { doctorId, startTime } },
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
//# sourceMappingURL=seed.js.map