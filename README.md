# GRAND HILLS HOTEL

## Hotel Room Booking System

**A Full-Stack Web-Based Hotel Management and Reservation System**

[![Live Website](https://img.shields.io/badge/Live%20Website-Visit%20Grand%20Hills%20Hotel-1f8b4d?style=for-the-badge)](https://grand-hills-hotel-booking-system.vercel.app/)

**Live Website:** https://grand-hills-hotel-booking-system.vercel.app/

**Backend API:** https://grand-hills-hotel-backend.onrender.com

---

# Academic Project Information

| Item | Details |
|---|---|
| Student Name | Niyogisubizo Benoit |
| Registration Number | 223007262 |
| Institution | University of Rwanda |
| School | College of Business and Economics (CBE) |
| Department | Business Information Technology (BIT) |
| Project Topic | Topic 71 - Hotel Room Booking System |
| Academic Year | 2026-2027 |

---

# 1. Project Overview

Grand Hills Hotel is a full-stack web-based hotel room booking system developed to simplify hotel reservations and daily hotel management operations.

The system provides an online platform where guests can explore hotel rooms, check availability, make reservations, and manage their bookings.

It also provides dedicated dashboards for receptionists and administrators to manage hotel operations, including reservations, guests, rooms, payments, staff, and hotel settings.

The system uses Next.js for the frontend, Django REST Framework for the backend, and Supabase PostgreSQL for database storage. Supabase Authentication manages user authentication.

The main objective is to provide a secure, reliable, and user-friendly hotel booking and management solution.

**Live application:**  
https://grand-hills-hotel-booking-system.vercel.app/

# 2. Project Objectives

The main objectives are:

1. Develop a web-based hotel room reservation system.
2. Allow guests to search for available rooms and make bookings online.
3. Prevent overlapping reservations for the same room.
4. Calculate booking prices on the server.
5. Implement secure authentication and role-based authorization.
6. Provide receptionists with tools to manage reservations and guest services.
7. Provide administrators with hotel management functionality.
8. Generate hotel occupancy information and management reports.
9. Apply database transactions and concurrency protection.
10. Deploy the application for online access and demonstration.

# 3. Technologies Used

| Technology | Purpose |
|---|---|
| Next.js | Frontend application |
| React | User interface components |
| TypeScript | Frontend programming language |
| Tailwind CSS | Interface styling |
| Python | Backend programming language |
| Django | Backend framework |
| Django REST Framework | REST API development |
| Supabase PostgreSQL | Relational database |
| Supabase Auth | User authentication |
| Supabase Storage | Hotel room image storage |
| Git | Version control |
| GitHub | Source code hosting |
| Vercel | Frontend deployment |
| Render | Backend deployment |

# 4. System Architecture

The application follows a three-tier architecture.

## 4.1 Presentation Tier

The presentation tier is developed using Next.js, React, TypeScript, and Tailwind CSS.

It provides interfaces for:

- Hotel visitors.
- Registered guests.
- Receptionists.
- Administrators.

It handles user interaction, form submission, room searches, dashboard navigation, and displaying API responses.

## 4.2 Application Tier

The application tier is developed using Django and Django REST Framework.

It handles:

- API requests and responses.
- Authentication verification.
- Role-based permissions.
- Input validation.
- Room availability checking.
- Booking creation and management.
- Booking price calculation.
- Payment management.
- Hotel management operations.
- Occupancy analytics.

## 4.3 Database Tier

The database tier uses Supabase PostgreSQL.

It stores:

- Hotel rooms.
- User profiles.
- Bookings.
- Payments.
- Reviews.
- Room gallery image references.
- Hotel settings.

Supabase Auth provides the authentication service, while Supabase Storage is used for hotel images.

## 4.4 Request Flow

The main booking request follows this process:

1. A guest selects a room and submits booking information through Next.js.
2. Next.js sends an HTTP request to the Django REST API.
3. The frontend includes the user's Supabase access token.
4. Django verifies the user's identity and role.
5. Django validates the booking information.
6. Django checks room availability and booking conflicts.
7. Django calculates the total price.
8. Django saves the booking in Supabase PostgreSQL.
9. Django returns the response to Next.js.
10. Next.js displays the booking result.

### Architecture Diagram

```mermaid
flowchart TD
    A[Guest / Receptionist / Admin]
    B[Next.js Frontend]
    C[Supabase Auth]
    D[Django REST API]
    E[Authentication and Permissions]
    F[Booking Business Logic]
    G[Supabase PostgreSQL]
    H[Supabase Storage]

    A --> B
    B <--> C
    B -->|HTTP Request and Access Token| D
    D --> E
    E --> F
    F <--> G
    B -->|Image URLs| H
    D -->|API Response| B
```

# 5. User Roles and Permissions

The system supports three main user roles.

## 5.1 Guest

Guests can:

- Register and log in.
- Browse hotel rooms.
- View room details and photographs.
- Search for available rooms using dates and guest capacity.
- Create reservations.
- View their own bookings.
- Cancel eligible bookings.
- View booking information and status.

## 5.2 Receptionist

Receptionists can:

- Access the receptionist dashboard.
- View hotel reservations.
- Confirm bookings.
- Edit eligible reservations.
- Cancel eligible reservations.
- Check guests in.
- Check guests out.
- View guest information.
- Manage payment records.
- View occupancy information.

## 5.3 Administrator

Administrators can:

- Access the administrator dashboard.
- View hotel statistics.
- Manage hotel rooms.
- Manage room images and galleries.
- Manage bookings.
- Manage guests.
- Manage staff accounts and roles.
- Manage payments.
- Configure hotel settings.
- View reports and analytics.

# 6. Main System Features

## 6.1 Public Hotel Website

- Hotel homepage.
- Hotel room listings.
- Room details.
- Room availability search.
- Hotel services and amenities.
- Image gallery.
- Contact information.
- Guest authentication access.
- Responsive navigation.

## 6.2 Guest Dashboard

- Guest account information.
- Room booking.
- Personal booking history.
- Booking status.
- Eligible booking cancellation.

## 6.3 Receptionist Dashboard

- Reservation overview.
- Booking confirmation.
- Reservation editing.
- Guest check-in.
- Guest check-out.
- Guest management.
- Payment management.
- Occupancy information.

## 6.4 Administrator Dashboard

- Hotel overview.
- Room management.
- Booking management.
- Guest management.
- Staff management.
- Payment management.
- Hotel settings.
- Reports and analytics.

# 7. Database Design

The system uses Supabase PostgreSQL as its relational database.

## 7.1 Main Database Tables

| Table | Description |
|---|---|
| `rooms` | Stores hotel room information, room types, prices, capacity, and status. |
| `profiles` | Stores user profile information and roles. |
| `bookings` | Stores room reservations, guest relationships, dates, totals, and booking status. |
| `payments` | Stores payment information related to reservations. |
| `reviews` | Stores guest reviews. |
| `room_gallery_images` | Stores room gallery image references. |
| `hotel_settings` | Stores hotel booking configuration. |

## 7.2 Database Relationships

The main relationships include:

- One guest profile can have multiple bookings.
- One room can have multiple bookings over different dates.
- One booking belongs to one guest.
- One booking belongs to one room.
- Payments are associated with bookings.
- Rooms can have multiple gallery images.

Primary keys and foreign keys maintain relationships between database records.

## 7.3 Database Constraints

The database design uses:

- Primary keys.
- Foreign keys.
- Required fields and NOT NULL constraints where applicable.
- Appropriate data types.
- Referential integrity.
- Booking date validation in application logic.

# 8. Booking Business Rules

The backend enforces the main hotel booking rules.

## 8.1 Date Validation

- Check-in date must be valid.
- Check-out date must be later than check-in.
- Past check-in dates are rejected.
- Hotel settings control whether same-day bookings are allowed.
- Maximum booking duration is controlled by hotel settings.

## 8.2 Booking Overlap Prevention

A room cannot have two active reservations that overlap.

The backend checks existing bookings using the following date-overlap condition:

```python
check_in__lt=check_out,
check_out__gt=check_in
```

Cancelled bookings are excluded from active booking conflict checks.

## 8.3 Server-Side Price Calculation

The booking total is calculated by Django, not trusted from the frontend.

**Total Price = Number of Nights × Room Price Per Night**

For example:

- Room price per night: 100
- Number of nights: 3
- Total booking price: 300

The backend retrieves the room price and calculates the total before saving the reservation.

## 8.4 HTTP Status Codes

The API uses appropriate HTTP status codes.

| Status | Meaning |
|---|---|
| 200 | Request completed successfully |
| 201 | Record created successfully |
| 400 | Invalid input or business rule violation |
| 401 | Authentication required or invalid |
| 403 | Permission denied |
| 404 | Requested record not found |
| 500 | Unexpected server error |

# 9. Authentication and Security

The application uses Supabase Authentication and Django REST Framework authentication.

The authentication process includes:

1. A user registers or logs in through Supabase Auth.
2. Supabase provides an access token.
3. The frontend includes the token in protected API requests.
4. Django verifies the token.
5. Django identifies the corresponding user profile.
6. Django checks the user's role and permissions.
7. The request is allowed or rejected according to the permission rules.

Role-based permissions protect guest, receptionist, and administrator operations.

The system also applies:

- Server-side validation.
- Guest booking ownership checks.
- Protected management endpoints.
- Database transactions for critical booking operations.
- CORS configuration for authorized frontend origins.
- Environment variables for sensitive configuration.

Private credentials must be stored in environment variables and must never be exposed in public frontend code or committed to version control.

# 10. Backend API

The backend is developed using Django REST Framework.

The main API functionality includes the following endpoint groups.

## 10.1 Public and Guest Endpoints

| Endpoint | Purpose |
|---|---|
| `/api/hotel/rooms/` | List hotel rooms |
| `/api/hotel/availability/` | Search available rooms |
| `/api/accounts/me/` | Retrieve authenticated user information |
| `/api/hotel/bookings/` | List or create guest bookings |
| `/api/hotel/bookings/<id>/cancel/` | Cancel an eligible guest booking |

## 10.2 Analytics Endpoint

| Endpoint | Purpose |
|---|---|
| `/api/hotel/analytics/occupancy/` | Calculate hotel occupancy information |

## 10.3 Receptionist Endpoints

| Endpoint | Purpose |
|---|---|
| `/api/hotel/receptionist/overview/` | Receptionist dashboard information |
| `/api/hotel/receptionist/bookings/` | Manage reservations |
| `/api/hotel/receptionist/bookings/<id>/` | Retrieve or edit a reservation |
| `/api/hotel/receptionist/bookings/<id>/status/` | Update booking status |
| `/api/hotel/receptionist/bookings/<id>/cancel/` | Cancel an eligible booking |
| `/api/hotel/receptionist/bookings/<id>/payment/` | Manage booking payment |
| `/api/hotel/receptionist/rooms/` | View rooms |
| `/api/hotel/receptionist/guests/` | View guest information |
| `/api/hotel/receptionist/payments/` | View payments |

## 10.4 Administrator Endpoints

| Endpoint | Purpose |
|---|---|
| `/api/hotel/admin/overview/` | Administrator dashboard |
| `/api/hotel/admin/bookings/` | Manage bookings |
| `/api/hotel/admin/rooms/` | Manage rooms |
| `/api/hotel/admin/guests/` | Manage guests |
| `/api/hotel/admin/staff/` | Manage staff |
| `/api/hotel/admin/staff/manage/` | Manage staff accounts |
| `/api/hotel/admin/payments/` | Manage payments |
| `/api/hotel/admin/reports/` | View reports |
| `/api/hotel/admin/settings/` | Manage hotel settings |

Individual detail endpoints are also available for relevant management resources.

# 11. Project Structure

The project is organized into frontend and backend applications.

```text
grand-hills-hotel-next/
│
├── backend/
│   ├── accounts/
│   ├── hotel/
│   ├── config/
│   ├── manage.py
│   ├── requirements.txt
│   └── .venv/
│
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   └── lib/
│   ├── public/
│   ├── package.json
│   └── README.md
│
├── backup/
│
└── README.md
```

This is a simplified representation. Individual folders contain additional application files, configurations, components, and resources.

# 12. Local Installation and Configuration

## 12.1 Requirements

Install the following software:

- Python.
- Node.js and npm.
- Git.
- A Supabase project.
- A code editor such as Visual Studio Code.

## 12.2 Backend Setup

Open PowerShell and navigate to the backend directory:

```powershell
cd backend
```

Activate the Python virtual environment:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install the required dependencies:

```powershell
pip install -r requirements.txt
```

Check the Django configuration:

```powershell
python manage.py check
```

Run the backend tests:

```powershell
python manage.py test
```

Start the Django development server:

```powershell
python manage.py runserver
```

The local backend normally runs at:

`http://127.0.0.1:8000/`

## 12.3 Frontend Setup

Open another PowerShell terminal and navigate to the frontend directory:

```powershell
cd frontend
```

Install dependencies:

```powershell
npm install
```

Start the Next.js development server:

```powershell
npm run dev
```

Open the website:

`http://localhost:3000/`

Both the frontend and backend must be running for complete local operation.

## 12.4 Environment Variables

The application requires environment variables for:

- Supabase project URL.
- Supabase authentication configuration.
- Django database connectivity.
- Backend API address.
- Backend authentication configuration.
- CORS and production security settings.

The frontend uses a `.env.local` file for its environment-specific settings.

Example frontend variable names:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url

NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key

NEXT_PUBLIC_DJANGO_API_URL=http://127.0.0.1:8000
```

Backend environment variables must be configured according to the Django settings and the actual database and Supabase configuration.

Never publish database passwords, Supabase secret keys, or access tokens.

# 13. Testing and Verification

## 13.1 Backend Testing

The backend has previously been tested using Django's system check and automated test suite.

Commands:

```powershell
python manage.py check

python manage.py test
```

**Previously recorded test results:**

| Test Information | Result |
|---|---:|
| Tests discovered | 38 |
| Tests passed | 38 |
| Failures | 0 |
| Errors | 0 |

These are recorded results from an earlier test run. Run the tests again to confirm the current codebase still passes.

The automated tests cover application functionality and role-based security permissions.

## 13.2 Frontend Production Build

The frontend production build can be tested using:

```powershell
npm run build
```

The latest recorded build completed successfully, including TypeScript validation and static page generation.

These results should be refreshed after significant code changes.

## 13.3 Manual Functional Testing

The system has undergone manual testing of:

- Guest dashboard operations.
- Receptionist dashboard operations.
- Administrator dashboard operations.
- Authentication and role-based access.
- Booking management.
- Booking confirmation.
- Check-in and check-out.
- Payment management.
- Dashboard navigation.

## 13.4 Overlapping Booking Verification

The application checks for existing reservations before accepting a booking.

An overlapping booking request is rejected by the backend with a validation response so the frontend can display an understandable message.

# 14. PostgreSQL Transactions and Concurrency Protection

The booking system uses PostgreSQL database transactions and row-level locking.

The main techniques include:

- Django `transaction.atomic()`.
- PostgreSQL row-level locking using `select_for_update()`.
- Rechecking room availability inside the transaction.
- Locking room records during booking creation and relevant booking updates.

This approach helps prevent two users from creating conflicting reservations for the same room and dates, provided all booking operations follow the same locking protocol.

A real simultaneous-user concurrency test should be performed using an isolated test database before claiming that concurrent execution has been verified.

## 14.1 Concurrency Verification Procedure

A suitable verification procedure is:

1. Prepare an isolated PostgreSQL test database.
2. Create two independent authenticated booking requests.
3. Make both requests target the same room and overlapping dates.
4. Execute the requests concurrently.
5. Inspect the returned API responses.
6. Verify the database contains only one active booking for the conflicting period.
7. Record the results.

The production hotel database should not be used for destructive concurrency testing.

# 15. Deployment

The system consists of two main applications deployed separately and configured to communicate with each other.

## 15.1 Frontend Deployment

The Next.js frontend is deployed using Vercel.

Deployment configuration:

- Source code repository: GitHub.
- Git branch: `main`.
- Frontend project directory: `frontend`.
- Hosting platform: Vercel.

The deployment process includes:

1. Pushing project source code to GitHub.
2. Connecting the repository to Vercel.
3. Configuring frontend environment variables.
4. Setting the project root directory to `frontend`.
5. Building and deploying the application.
6. Verifying the deployed website.

## 15.2 Backend Deployment

The Django backend is deployed using Render.

Deployment configuration:

- Source code repository: GitHub.
- Git branch: `main`.
- Backend project directory: `backend`.
- Hosting platform: Render.

The deployment process includes:

1. Pushing project source code to GitHub.
2. Creating a Python web service on Render.
3. Configuring the backend project directory.
4. Installing dependencies from `requirements.txt`.
5. Configuring production environment variables.
6. Configuring Supabase PostgreSQL connectivity.
7. Configuring production security settings.
8. Configuring allowed hosts and CORS settings.
9. Running the production startup command.
10. Verifying the API endpoints.

## 15.3 Production Configuration

The production deployment uses:

- HTTPS for communication.
- Supabase PostgreSQL for application data.
- Supabase Auth for authentication.
- Supabase Storage for hotel images.
- Vercel for frontend hosting.
- Render for backend hosting.
- GitHub for source code management.

The following configuration must be maintained:

- Database credentials must remain private.
- Supabase authentication must work correctly.
- Django must accept requests from the deployed frontend.
- CORS settings must contain authorized frontend origins.
- Allowed hosts must be configured.
- Production environment variables must be correct.
- Protected endpoints must enforce authentication and permissions.
- File and image storage must work correctly.

## 15.4 Production URLs

The Grand Hills Hotel Booking System has been successfully deployed.

| Application | Hosting Platform | Production URL |
|---|---|---|
| Grand Hills Hotel Website | Vercel | https://grand-hills-hotel-booking-system.vercel.app/ |
| Django REST API | Render | https://grand-hills-hotel-backend.onrender.com |
| Database | Supabase | PostgreSQL |
| Authentication | Supabase | Supabase Auth |
| Source Code | GitHub | https://github.com/Niyogisubizo743/grand-hills-hotel-booking-system |

**Live Application:**

https://grand-hills-hotel-booking-system.vercel.app/

The Next.js frontend communicates with the Django REST API through HTTPS requests.

The Django backend connects to Supabase PostgreSQL for hotel application data and uses Supabase Authentication to verify users.

# 16. Lecturer Demonstration Guide

The following procedure demonstrates the integration of the frontend, backend, authentication, and database.

## 16.1 Guest Booking Demonstration

1. Open the Grand Hills Hotel website.
2. Log in using a guest account.
3. Search for available rooms.
4. Select a room.
5. Enter booking dates and guest information.
6. Submit the booking.
7. Inspect the browser Network tab.
8. Identify the Django booking API request.
9. Inspect the request status and response.
10. Open Supabase Table Editor.
11. Verify that the booking was saved in the database.

## 16.2 Receptionist Demonstration

1. Log in using a receptionist account.
2. Open the receptionist dashboard.
3. View the reservation created by the guest.
4. Confirm the reservation.
5. Demonstrate guest check-in.
6. Demonstrate guest check-out.
7. Show payment management.

## 16.3 Overlapping Booking Demonstration

1. Select a room with an existing active booking.
2. Submit another booking for overlapping dates.
3. Inspect the API response.
4. Show the HTTP 400 validation response.
5. Explain how the backend prevents the conflicting reservation.

## 16.4 Administrator Demonstration

1. Log in using an administrator account.
2. Open the administrator dashboard.
3. Demonstrate room management.
4. Demonstrate booking management.
5. Demonstrate guest and staff management.
6. Demonstrate payment management.
7. Show hotel settings and reports.

## 16.5 Automated Testing Demonstration

Show the Django terminal and execute:

```powershell
python manage.py test
```

Explain the test results and how they help verify the backend functionality and permissions.

# 17. Lecturer's Integration Question

**Question: Which tier talks to Supabase?**

The expected explanation is:

Django is responsible for hotel booking database operations. Next.js sends HTTP requests to the Django REST API. Django validates requests, applies business rules, and communicates with Supabase PostgreSQL.

Supabase Auth manages user authentication. The frontend obtains an access token and sends it to Django, where the backend verifies the user's identity and role.

Evidence can be demonstrated through:

- Browser Network tab.
- Django terminal request logs.
- Supabase Table Editor.
- Authentication request and response information.

The access token itself must not be exposed during the demonstration.

# 18. Future Improvements

Possible future improvements include:

- Real simultaneous-user concurrency testing.
- Additional automated integration tests.
- Enhanced reporting and analytics.
- Improved production monitoring.
- Further performance optimization.
- Additional hotel management features.

# 19. Conclusion

Grand Hills Hotel provides a web-based solution for hotel reservations and hotel management.

The system integrates Next.js, Django REST Framework, Supabase PostgreSQL, and Supabase Authentication to provide room availability searches, guest reservations, role-based dashboards, booking management, payments, and hotel administration.

The application applies server-side validation, booking price calculation, and database transaction techniques to support reliable reservation management.

The project has been deployed using Vercel for the frontend and Render for the backend, with Supabase providing database, authentication, and storage services.

The project demonstrates the practical application of full-stack web development, relational database management, REST API development, authentication, and software testing.

---

# Project Author

**Student Name:** Niyogisubizo Benoit

**Registration Number:** 223007262

**Institution:** University of Rwanda

**School:** College of Business and Economics (CBE)

**Department:** Business Information Technology (BIT)

**Academic Year:** 2026-2027

**Project Title:** Grand Hills Hotel - Hotel Room Booking System

**Live Website:** https://grand-hills-hotel-booking-system.vercel.app/

**GitHub Repository:** https://github.com/Niyogisubizo743/grand-hills-hotel-booking-system