# CareFlow

- **Live Frontend URL:** [Live Site](https://careflow-marufbytes.vercel.app/login)
- **Live Backend URL:** [Backend](https://careflow-5by0.onrender.com)

CareFlow is a multi-branch healthcare appointment platform with doctor scheduling, patient booking, and a live queue.

## Tech stack

- **Frontend:** Next.js App Router, TypeScript, Tailwind CSS, Recharts
- **Backend:** NestJS, TypeScript, Prisma ORM
- **Database:** Neon PostgreSQL
- **Authentication:** JWT with server-side role guards
- **Live updates:** Server-Sent Events (SSE)

## Core engineering highlights

| Concern | CareFlow implementation |
| --- | --- |
| Double-booking and concurrency | Unique `Appointment.slotId` constraint plus Prisma transactions and slot availability checks |
| Real-time queue updates | Server-Sent Events stream publishes the doctor's current and waiting queue after appointment changes |
| Emergency cancellation and next-day rescheduling | Bulk status updates to `RESCHEDULE_REQUIRED`, cancellation of remaining slots, patient notifications, and a transaction that reserves a replacement slot and rebooks the appointment |
| Optimistic locking | Appointment `version` is checked during status updates; stale updates return `409 Conflict` |
| Audit logging | `AuditLog` records appointment, doctor approval, and schedule actions with old/new values |
| ACID transactions | Prisma `$transaction` groups related writes; errors roll back the entire operation |
| Server-side role access | JWT and role guards restrict `OWNER`, `DOCTOR`, and `PATIENT` routes |
| Multi-branch and room scheduling | Doctors have optional branch, room, and working-hour assignments; Owner approval checks room/time clashes within a branch |

## Database schema (ERD)

The ERD below reflects the models, scalar fields, enums, and relations in [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma). Relation fields are represented by the relationship lines.

Enums: `Role = PATIENT | DOCTOR | OWNER`; `DoctorApprovalStatus = PENDING | APPROVED | REJECTED`; `AppointmentStatus = BOOKED | CHECKED_IN | IN_PROGRESS | COMPLETED | CANCELLED | RESCHEDULE_REQUIRED`.

```mermaid
erDiagram
    User {
        String id PK "default uuid()"
        String email UK
        String passwordHash
        String fullName
        Int age "optional"
        Role role "PATIENT | DOCTOR | OWNER; default PATIENT"
        DateTime createdAt "default now()"
    }

    Branch {
        String id PK "default uuid()"
        String name
        String address
        DateTime createdAt "default now()"
    }

    Doctor {
        String id PK "default uuid()"
        String userId FK, UK
        String branchId FK "optional"
        String specialization
        String roomNumber "optional"
        String scheduleStartTime "optional"
        String scheduleEndTime "optional"
        DoctorApprovalStatus approvalStatus "PENDING | APPROVED | REJECTED; default APPROVED"
        Int slotDurationMinutes "default 15"
    }

    TimeSlot {
        String id PK "default uuid()"
        String doctorId FK
        String branchId FK
        DateTime startTime "unique with doctorId"
        DateTime endTime
        Boolean isAvailable "default true"
        Boolean isCancelled "default false"
    }

    Appointment {
        String id PK "default uuid()"
        String slotId FK, UK
        String patientId FK
        AppointmentStatus status "BOOKED | CHECKED_IN | IN_PROGRESS | COMPLETED | CANCELLED | RESCHEDULE_REQUIRED; default BOOKED"
        Int queueNumber
        Int version "default 1"
        DateTime createdAt "default now()"
        DateTime updatedAt "@updatedAt"
    }

    AuditLog {
        String id PK "default uuid()"
        String actorId FK
        String action
        String entityType
        String entityId
        Json oldValue "optional"
        Json newValue "optional"
        DateTime createdAt "default now()"
    }

    Notification {
        String id PK "default uuid()"
        String userId FK
        String message
        Boolean isRead "default false"
        DateTime createdAt "default now()"
    }

    User ||--o| Doctor : "has doctorProfile"
    Branch o|--o{ Doctor : "doctor branch"
    Doctor ||--o{ TimeSlot : "has slots"
    Branch ||--o{ TimeSlot : "has slots"
    TimeSlot ||--o| Appointment : "appointment slot"
    User ||--o{ Appointment : "patient appointments"
    User ||--o{ AuditLog : "actor auditLogs"
    User ||--o{ Notification : "has notifications"
```

## Demo credentials

The seed uses `Password123!` for its demo users. It includes an Owner, patient accounts, and doctors assigned across **7 Dhaka branches**. It creates today's seed slots; missing daily slots can also be generated on demand from an approved doctor's schedule.

| Role | Email | Password | Details |
| --- | --- | --- | --- |
| Owner | `owner@careflow.com` | `Password123!` | CareFlow Owner |
| Doctor | `dr.rahman@careflow.com` | `Password123!` | Cardiology, Dhanmondi Branch |
| Patient | `patient1@careflow.com` | `Password123!` | Tanvir Hossain, age 26 |
| Patient | `patient2@careflow.com` | `Password123!` | Farhana Akter, age 34 |

These credentials are for local development and demos only.

## Local setup

### Backend

```bash
cd backend
npm install
```

Copy `.env.example` to `.env`, then set `DATABASE_URL` to your PostgreSQL/Neon connection string and set a private `JWT_SECRET`.

```bash
npx prisma db push
npx prisma db seed
npm run start:dev
```

The API runs on `http://localhost:3001` by default.

### Frontend

```bash
cd frontend
npm install
```

Copy `.env.example` to `.env.local`. Set `NEXT_PUBLIC_API_URL` to the backend URL (default: `http://localhost:3001`), then run:

```bash
npm run dev
```

The frontend runs on `http://localhost:3000` by default.

### Backend tests

```bash
cd backend
npm run test
```
