# CineSeat — Phase 1: Auth

Movie & event ticket booking platform (BookMyShow/District-style, original brand and design).
Phase 1 covers Welcome, Sign In / Create Account, OTP verification, guest entry and forgot password,
matching the approved light design: white form panel, navy ink, coral-red primary, cinematic featured-film panel.

## Run locally

Prerequisites: Node 20+, Java 21, Maven, PostgreSQL.

1. Create the database: `CREATE DATABASE cineseat_auth;`
2. Backend (port 8091):
   ```powershell
   cd backend\auth-service
   $env:DB_USERNAME="postgres"; $env:DB_PASSWORD="postgres"
   mvn spring-boot:run
   ```
   Optional real OTP email: set `MAIL_USERNAME` / `MAIL_PASSWORD` (Gmail App Password).
   Without mail settings, the OTP is printed in the backend console for local testing.
3. Frontend (port 5175):
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   Open http://localhost:5175

## Seeded accounts (local only — change before any deployment)

| Role | Email | Password |
|---|---|---|
| Customer | customer@cineseat.in | Customer@123 |
| Theatre Partner | partner@cineseat.in | Partner@123 |
| Admin | admin@cineseat.in | Admin@123 |

Seeded accounts are email-verified and can sign in immediately. New registrations must verify the 6-digit OTP.

## API

- `POST /api/auth/register` — name, email, mobile, password → sends OTP
- `POST /api/auth/login` — email, password → JWT access token + refresh token + user
- `POST /api/auth/otp/verify` — email, code → tokens + user
- `POST /api/auth/otp/resend` — email
- `POST /api/auth/forgot-password` — email (uniform response; reset delivery in notification phase)

Security: BCrypt password hashing, OTP stored hashed with 5-minute expiry and 5-attempt limit,
JWT access token (15 min), hashed rotating refresh-token records (30 days), stateless Spring Security.

## Next phases

Home → Movie details → Theatre/showtime → Seat selection (Redis lock) → Food/offers/checkout →
QR ticket/my bookings → Theatre partner → Admin → Deployment + interview system-design docs.
