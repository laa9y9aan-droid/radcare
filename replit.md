# Overview

RadCare is a bilingual (English/Arabic) radiotherapy companion application designed to guide cancer patients through their radiation therapy journey. The application provides personalized treatment information, tracks treatment progress, manages side effects, and offers appointment scheduling capabilities. It also includes a doctor dashboard for healthcare providers to monitor and manage patient care.

The application is built as a full-stack web application with a React-based single-page application (SPA) frontend and an Express.js REST API backend. It supports both patient and doctor user roles with role-based access control.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

**Framework**: React 18 with TypeScript, utilizing functional components and hooks throughout.

**Routing**: Uses Wouter for lightweight client-side routing with protected routes for authenticated users.

**State Management**: 
- React Context API for global state (Language, Treatment, Reminders, FAQ, Auth)
- TanStack Query (React Query) for server state management and caching
- Local state with useState for component-specific needs

**UI Framework**: 
- Radix UI primitives for accessible, unstyled components
- Tailwind CSS v4 with custom theme configuration for styling
- shadcn/ui component library pattern (components built on Radix + Tailwind)
- Supports dynamic theming via theme.json

**Internationalization**: 
- Custom i18n implementation supporting English and Arabic
- RTL (right-to-left) layout support for Arabic
- Font switching between Nunito Sans (English) and Noto Sans Arabic

**Key Features**:
- Multi-stage treatment journey tracking (5 stages: Simulation, Planning, Treatment, Care, Follow-up)
- Treatment area selection (head/neck, breast, prostate, lung, abdomen, pelvic)
- Side effect tracking with severity levels and notes
- Session progress tracking
- Appointment and medication reminders
- Interactive onboarding tour for new users
- Treatment calendar with event management
- AI Assistant integration - 24/7 access to ChatGPT-powered radiotherapy assistant for answering patient questions and concerns

## Backend Architecture

**Framework**: Express.js with TypeScript running on Node.js

**API Design**: RESTful API with JWT-based authentication

**Key Endpoints**:
- `/api/auth/login` - User authentication with JWT token generation
- `/api/auth/register` - User registration
- `/api/auth/logout` - Session termination
- `/api/user` - User profile management (GET/PATCH)
- `/api/preferences` - User preference management
- `/api/reminders` - Reminder CRUD operations
- `/api/doctor/*` - Doctor-specific endpoints for patient management

**Authentication & Authorization**:
- JWT (JSON Web Tokens) for stateless authentication
- Bearer token sent in Authorization header
- Scrypt for secure password hashing with salt
- Middleware-based route protection
- Role-based access control (patient vs doctor roles)

**Security Considerations**:
- Password hashing before storage
- Timing-safe password comparison to prevent timing attacks
- JWT secret key (environment variable or default)
- Token expiration set to 30 days

**Build Process**:
- Development: tsx for TypeScript execution with hot reload
- Production: Vite for frontend bundling, esbuild for backend bundling
- Separate client and server build outputs

## Data Storage Solutions

**ORM**: Drizzle ORM for type-safe database operations

**Database Schema**:
- `users` table: Core user data including authentication credentials, medical information (cancer type, sessions), and role
- `user_preferences` table: Language preference, selected treatment area, current treatment stage
- `reminders` table: Appointment and medication reminders with bilingual content

**Storage Implementation**:
- Interface-based storage abstraction (IStorage)
- In-memory storage implementation (MemStorage) for development/testing
- Database connection via Neon serverless PostgreSQL driver (@neondatabase/serverless)
- Environment variable for DATABASE_URL connection string

**Data Patterns**:
- Foreign key relationships (user_preferences and reminders reference users)
- Bilingual data storage (separate columns for English and Arabic content)
- Soft type system with text fields for flexibility (gender, cancer type, etc.)

## External Dependencies

**Database**: 
- PostgreSQL via Neon serverless driver
- Drizzle Kit for schema migrations
- Connection pooling handled by Neon driver

**UI Component Libraries**:
- Radix UI suite (20+ component primitives)
- Lucide React for icons
- Remix Icon CDN for additional iconography
- date-fns for date formatting with locale support

**Development Tools**:
- Vite with React plugin for frontend development
- @replit/vite-plugin-shadcn-theme-json for dynamic theming
- @replit/vite-plugin-runtime-error-modal for error handling in Replit environment
- @replit/vite-plugin-cartographer for code mapping (Replit-specific)

**Build & Type Safety**:
- TypeScript for static typing
- Zod for runtime validation and schema definition
- drizzle-zod for generating Zod schemas from database schema

**Authentication & Security**:
- jsonwebtoken for JWT token generation and verification
- Node.js crypto module (scrypt) for password hashing

**Form Handling**:
- React Hook Form for form state management
- @hookform/resolvers for Zod integration
- Client-side validation before API calls

**Note**: The application uses Drizzle ORM with PostgreSQL (via Neon), though the database is expected to be provisioned externally and connected via the DATABASE_URL environment variable.