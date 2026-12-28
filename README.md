# CareFlow — Multi-Branch Healthcare & Live Queue System

CareFlow is a multi-branch healthcare appointment platform with doctor scheduling, slot booking, and a live patient queue.

## Database Schema (ERD)

Generated from [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma).

```mermaid
erDiagram
    User {
        String id PK
        String email UK
        String passwordHash
        String fullName
        Role role "PATIENT | DOCTOR | ADMIN (default PATIENT)"
        DateTime createdAt
    }

    Branch {
        String id PK
        String name
        String address
        DateTime createdAt
    }

    Doctor {
        String id PK
        String userId FK, UK
        String branchId FK
        String specialization
    }

    TimeSlot {
        String id PK
        String doctorId FK "unique with startTime"
        String branchId FK
        DateTime startTime "unique with doctorId"
        DateTime endTime
        Boolean isAvailable "default true"
    }

    Appointment {
        String id PK
        String slotId FK, UK
        String patientId FK
        AppointmentStatus status "BOOKED | CHECKED_IN | IN_PROGRESS | COMPLETED | CANCELLED | RESCHEDULE_REQUIRED"
        Int queueNumber
        Int version "optimistic locking, default 1"
        DateTime createdAt
        DateTime updatedAt
    }

    AuditLog {
        String id PK
        String actorId FK
        String action
        String entityType
        String entityId
        Json oldValue "nullable"
        Json newValue "nullable"
        DateTime createdAt
    }

    Notification {
        String id PK
        String userId FK
        String message
        Boolean isRead "default false"
        DateTime createdAt
    }

    User ||--o| Doctor : "has doctor profile"
    Branch ||--o{ Doctor : "employs"
    Doctor ||--o{ TimeSlot : "offers"
    Branch ||--o{ TimeSlot : "hosts"
    TimeSlot ||--o| Appointment : "booked as"
    User ||--o{ Appointment : "books (PatientAppointments)"
    User ||--o{ AuditLog : "performs"
    User ||--o{ Notification : "receives"
```

## Demo Credentials

Seed the database with `npx prisma db seed` (run inside `backend/`). The seed is idempotent and also creates 2 branches and 12 time slots (today + tomorrow).

| Role    | Email                     | Password       | Details                               |
| ------- | ------------------------- | -------------- | ------------------------------------- |
| Admin   | `admin@careflow.com`      | `Password123!` | System administrator                  |
| Doctor  | `dr.rahman@careflow.com`  | `Password123!` | Cardiology — Dhanmondi Branch         |
| Doctor  | `dr.sultana@careflow.com` | `Password123!` | Internal Medicine — Uttara Branch     |
| Patient | `patient1@careflow.com`   | `Password123!` | Demo patient                          |
| Patient | `patient2@careflow.com`   | `Password123!` | Demo patient                          |

> **Note:** These credentials are for local development/demo only. Never use them in production.
