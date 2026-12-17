# Grand Hills Hotel – Frontend

## 1. Overview

This directory contains the frontend application for the Grand Hills Hotel Room Booking System.

The application is developed using Next.js, TypeScript, and Tailwind CSS. It provides an interactive interface for guests, receptionists, and administrators.

## 2. Technologies

- Next.js (App Router)
- React
- TypeScript
- Tailwind CSS
- Supabase JavaScript Client
- Supabase Authentication

## 3. Main Features

### Public Website
- Hotel homepage and navigation.
- Hotel room listings and room details.
- Room availability search.
- Hotel services and amenities.
- Gallery and contact information.
- Guest login and registration access.

### Guest Dashboard
- View personal booking information.
- Search and book rooms.
- View booking status.
- Cancel eligible reservations.

### Receptionist Dashboard
- View and manage reservations.
- Confirm bookings.
- Check guests in and out.
- Edit or cancel eligible bookings.
- Manage guest information.
- Process payments.

### Administrator Dashboard
- View hotel statistics.
- Manage rooms and room images.
- Manage bookings.
- Manage guests and staff.
- Manage payments.
- Configure hotel settings.
- View reports and analytics.

## 4. Project Structure

The frontend uses the Next.js App Router.

Main application routes include:

- `/` – Hotel homepage.
- `/login` – Authentication page.
- `/rooms/[id]` – Room details.
- `/guest-dashboard` – Guest dashboard.
- `/receptionist-dashboard` – Receptionist dashboard.
- `/admin-dashboard` – Administrator dashboard.

## 5. Backend Integration

The frontend communicates with the Django REST Framework backend through HTTP requests.

The backend handles:
- Booking validation.
- Room availability.
- Booking price calculation.
- Database operations.
- Role-based authorization.
- Hotel management operations.

Supabase Auth handles user authentication. The frontend obtains the user's access token and sends it to Django using the Authorization header.

## 6. Environment Configuration

Create a `.env.local` file inside the frontend directory.

Configure the required environment variables using your actual Supabase project details and Django API address.

Example variable names:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
NEXT_PUBLIC_DJANGO_API_URL=http://127.0.0.1:8000
```

Do not commit `.env.local` or expose secret keys in frontend code.

## 7. Installation

Open a terminal in the frontend directory:

```powershell
cd frontend
```

Install dependencies:

```powershell
npm install
```

Start the development server:

```powershell
npm run dev
```

Open:

http://localhost:3000

Make sure the Django backend is also running.

## 8. Production Build

To check whether the frontend is ready for production:

```powershell
npm run build
```

To start the production application after building:

```powershell
npm run start
```

## 9. Testing

The frontend production build has previously completed successfully.

The build process checks TypeScript and generates the application pages.

Run `npm run build` again after making changes to confirm that the latest version builds successfully.

## 10. Related Documentation

The main project documentation is available in:

`../README.md`

It describes the complete hotel booking system, including its architecture, database, backend, user roles, business rules, testing, and deployment.