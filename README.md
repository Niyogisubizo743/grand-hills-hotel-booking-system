# GRAND HILLS HOTEL
## Hotel Room Booking System
### A Full-Stack Web-Based Hotel Management and Reservation System

**Live Website:** https://grand-hills-hotel-booking-system.vercel.app/

**Backend API:** https://grand-hills-hotel-backend.onrender.com

---

## Academic Project Information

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

I developed **Grand Hills Hotel** as a full-stack web-based hotel room booking system to simplify hotel reservations and daily hotel management operations.

My aim was to develop an online platform where guests can explore hotel rooms, check availability, make reservations, and manage their bookings without having to visit the hotel physically.

I also developed dedicated dashboards for receptionists and administrators to support hotel operations, including reservation management, guest management, room management, payment records, staff management, and hotel settings.

To develop this application, I used Next.js for the frontend, Django REST Framework for the backend, and Supabase PostgreSQL for database storage. I also integrated Supabase Authentication to manage user authentication.

Through this project, I aimed to provide a secure, reliable, and user-friendly solution for hotel booking and management.

**Live application:**

https://grand-hills-hotel-booking-system.vercel.app/

# 2. Project Objectives

The main objectives I aimed to achieve through this project were:

- To develop a web-based hotel room reservation system.
- To allow guests to search for available rooms and make bookings online.
- To prevent overlapping reservations for the same room.
- To calculate booking prices on the server instead of trusting frontend calculations.
- To implement secure authentication and role-based authorization.
- To provide receptionists with tools to manage reservations and guest services.
- To provide administrators with hotel management functionality.
- To generate hotel occupancy information and management reports.
- To apply database transactions and concurrency protection to critical booking operations.
- To deploy the application so that it can be accessed and demonstrated online.

# 3. Technologies Used

I selected the following technologies to develop and deploy the application:

| Technology | How I Used It |
|---|---|
| Next.js | Developing the frontend application |
| React | Building reusable user interface components |
| TypeScript | Writing frontend application code |
| Tailwind CSS | Styling the website and dashboards |
| Python | Backend programming |
| Django | Developing the backend application |
| Django REST Framework | Creating REST API endpoints |
| Supabase PostgreSQL | Storing relational application data |
| Supabase Auth | Managing user authentication |
| Supabase Storage | Storing hotel room images |
| Git | Managing source code versions |
| GitHub | Hosting the project source code |
| Vercel | Deploying the frontend |
| Render | Deploying the backend |

# 4. System Architecture

I designed the application using a three-tier architecture. This separates the presentation layer, application logic, and database operations.

## 4.1 Presentation Tier

I developed the presentation tier using Next.js, React, TypeScript, and Tailwind CSS.

This tier provides the user interfaces for:

- Hotel visitors.
- Registered guests.
- Receptionists.
- Administrators.

I used this tier to handle user interactions, form submissions, room searches, dashboard navigation, and the display of responses received from the backend API.

## 4.2 Application Tier

I developed the application tier using Django and Django REST Framework.

This tier is responsible for processing application requests and enforcing the main business rules.

Its responsibilities include:

- Processing API requests and responses.
- Verifying authentication.
- Applying role-based permissions.
- Validating user input.
- Checking room availability.
- Creating and managing bookings.
- Calculating booking prices.
- Managing payment records.
- Supporting hotel management operations.
- Providing occupancy analytics.

## 4.3 Database Tier

I used Supabase PostgreSQL as the relational database for storing the application's data.

The main data stored includes:

- Hotel rooms.
- User profiles.
- Bookings.
- Payments.
- Reviews.
- Room gallery image references.
- Hotel settings.

I also integrated Supabase Auth for authentication and Supabase Storage for storing hotel images.

## 4.4 Request Flow

The following steps explain how I designed the main booking request process:

1. A guest selects a room and submits booking information through the Next.js frontend.
2. Next.js sends an HTTP request to the Django REST API.
3. The frontend includes the user's Supabase access token when making a protected request.
4. Django verifies the user's identity and role.
5. Django validates the booking information.
6. Django checks room availability and possible booking conflicts.
7. Django calculates the total booking price.
8. Django saves the booking in Supabase PostgreSQL.
9. Django returns a response to Next.js.
10. Next.js displays the booking result to the guest.

### Architecture Diagram

The diagram below represents the architecture I used to connect the frontend, backend, authentication service, database, and image storage.

[Insert the actual system architecture diagram here.]

# 5. User Roles and Permissions

I implemented three main user roles to separate the responsibilities and permissions of different users.

## 5.1 Guest

I provided guests with the following functionality:

- Register and log in.
- Browse hotel rooms.
- View room details and photographs.
- Search for available rooms using dates and guest capacity.
- Create reservations.
- View their own bookings.
- Cancel eligible bookings.
- View booking information and status.

## 5.2 Receptionist

I provided receptionists with a dedicated dashboard to support daily hotel operations.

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

I also implemented an administrator role for managing the main hotel operations.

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

During development, I organized the application into a public hotel website and three role-based dashboards.

## 6.1 Public Hotel Website

I developed the public website with the following features:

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

The guest dashboard allows registered guests to:

- View account information.
- Make room bookings.
- View personal booking history.
- Check booking status.
- Cancel eligible bookings.

## 6.3 Receptionist Dashboard

I developed the receptionist dashboard to support:

- Reservation overview.
- Booking confirmation.
- Reservation editing.
- Guest check-in.
- Guest check-out.
- Guest management.
- Payment management.
- Occupancy information.

## 6.4 Administrator Dashboard

I developed the administrator dashboard to provide access to:

- Hotel overview.
- Room management.
- Booking management.
- Guest management.
- Staff management.
- Payment management.
- Hotel settings.
- Reports and analytics.

# 7. Database Design

I used Supabase PostgreSQL as the relational database for my project.

I organized the database into related tables so that the application can store and retrieve hotel information consistently.

## 7.1 Main Database Tables

| Table | Purpose |
|---|---|
| `rooms` | Stores hotel room information, room types, prices, capacity, and status. |
| `profiles` | Stores user profile information and roles. |
| `bookings` | Stores room reservations, guest relationships, dates, totals, and booking status. |
| `payments` | Stores payment information related to reservations. |
| `reviews` | Stores guest reviews. |
| `room_gallery_images` | Stores room gallery image references. |
| `hotel_settings` | Stores hotel booking configuration. |

## 7.2 Database Relationships

I designed the main database relationships as follows:

- One guest profile can have multiple bookings.
- One room can have multiple bookings over different dates.
- One booking belongs to one guest.
- One booking belongs to one room.
- Payments are associated with bookings.
- Rooms can have multiple gallery images.

I used primary keys and foreign keys to maintain relationships between database records.

## 7.3 Database Constraints

In designing the database, I used or considered the following database integrity mechanisms:

- Primary keys.
- Foreign keys.
- Required fields and NOT NULL constraints where applicable.
- Appropriate data types.
- Referential integrity.
- Booking date validation in application logic.

# 8. Booking Business Rules

One of the important parts of my project was implementing booking rules in the Django backend.

I placed the main validation and price calculation on the server so that the frontend cannot be trusted to make these decisions.

## 8.1 Date Validation

I implemented booking date validation to ensure that:

- The check-in date is valid.
- The check-out date is later than the check-in date.
- Past check-in dates are rejected.
- Hotel settings control whether same-day bookings are allowed.
- Maximum booking duration is controlled by hotel settings.

## 8.2 Booking Overlap Prevention

I implemented a booking conflict check to prevent the same room from being reserved by different guests for overlapping dates.

The date-overlap condition used in the backend is:

```python
check_in__lt=check_out,
check_out__gt=check_in
```

I exclude cancelled bookings from active booking conflict checks.

This validation helps ensure that a room is not assigned to conflicting active reservations.

## 8.3 Server-Side Price Calculation

I implemented booking price calculation in Django rather than trusting a total price submitted by the frontend.

The calculation is:

**Total Price = Number of Nights × Room Price Per Night**

For example:

| Item | Value |
|---|---:|
| Room price per night | 100 |
| Number of nights | 3 |
| Total booking price | 300 |

The backend retrieves the room price and calculates the total before saving the reservation.

## 8.4 HTTP Status Codes

I used appropriate HTTP status codes to communicate the results of API requests.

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

I integrated Supabase Authentication with Django REST Framework to manage user authentication and protect application endpoints.

The authentication process works as follows:

1. A user registers or logs in through Supabase Auth.
2. Supabase provides an access token.
3. The frontend includes the token in protected API requests.
4. Django verifies the token.
5. Django identifies the corresponding user profile.
6. Django checks the user's role and permissions.
7. Django allows or rejects the request according to the permission rules.

I implemented role-based permissions to separate guest, receptionist, and administrator operations.

I also applied the following security measures:

- Server-side validation.
- Guest booking ownership checks.
- Protected management endpoints.
- Database transactions for critical booking operations.
- CORS configuration for authorized frontend origins.
- Environment variables for sensitive configuration.

I keep private credentials in environment variables. Database passwords, Supabase secret keys, and access tokens should never be exposed in public frontend code or committed to version control.

# 10. Backend API

I developed the backend using Django REST Framework to provide API endpoints through which the Next.js frontend communicates with the application.

The main API functionality is organized into the following endpoint groups.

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

I organized my project into separate frontend and backend applications to make development and maintenance easier.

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

This is a simplified representation of my project structure. Individual folders contain additional application files, configurations, components, and resources.

# 12. Local Installation and Configuration

The following instructions explain how I set up the project for local development.

## 12.1 Requirements

Before running the application, I need the following software and services:

- Python.
- Node.js and npm.
- Git.
- A Supabase project.
- A code editor such as Visual Studio Code.

## 12.2 Backend Setup

First, I open PowerShell and navigate to the backend directory:

```powershell
cd backend
```

I activate the Python virtual environment:

```powershell
.\.venv\Scripts\Activate.ps1
```

I install the required dependencies:

```powershell
pip install -r requirements.txt
```

I check the Django configuration:

```powershell
python manage.py check
```

I can run the backend tests using:

```powershell
python manage.py test
```

Finally, I start the Django development server:

```powershell
python manage.py runserver
```

The local backend normally runs at:

```text
http://127.0.0.1:8000/
```

## 12.3 Frontend Setup

I open another PowerShell terminal and navigate to the frontend directory:

```powershell
cd frontend
```

I install the frontend dependencies:

```powershell
npm install
```

I start the Next.js development server:

```powershell
npm run dev
```

I can then open the website at:

```text
http://localhost:3000/
```

Both the frontend and backend must be running for complete local operation.

## 12.4 Environment Variables

I use environment variables to configure the application for different environments.

The application requires configuration for:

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

I configure the backend environment variables according to the Django settings and the actual database and Supabase configuration.

I never publish database passwords, Supabase secret keys, or access tokens.

# 13. Testing and Verification

I used Django's system check, automated tests, frontend build checks, and manual functional testing to verify different parts of the application.

## 13.1 Backend Testing

I use Django's built-in testing framework to test backend functionality and permissions.

The commands are:

```powershell
python manage.py check

python manage.py test
```

My previously recorded test results were:

| Test Information | Result |
|---|---:|
| Tests discovered | 38 |
| Tests passed | 38 |
| Failures | 0 |
| Errors | 0 |

These are results from an earlier test run. I should run the tests again to confirm that the current codebase still passes.

The automated tests cover application functionality and role-based security permissions.

## 13.2 Frontend Production Build

I use the following command to check whether the frontend can be built for production:

```powershell
npm run build
```

My latest recorded build completed successfully, including TypeScript validation and static page generation.

I should repeat this check after significant code changes to confirm that the current version still builds successfully.

## 13.3 Manual Functional Testing

I have also used manual testing to check important parts of the application, including:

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

I implemented backend validation to check existing reservations before accepting a new booking.

When a booking request overlaps with an existing active reservation for the same room, the backend rejects the request with a validation response so that the frontend can display an understandable message.

# 14. PostgreSQL Transactions and Concurrency Protection

For critical booking operations, I use PostgreSQL database transactions and row-level locking techniques.

The main techniques used in my booking implementation include:

- Django `transaction.atomic()`.
- PostgreSQL row-level locking using `select_for_update()`.
- Rechecking room availability inside the transaction.
- Locking room records during booking creation and relevant booking updates.

I use these techniques to help prevent two users from creating conflicting reservations for the same room and dates.

This protection depends on all relevant booking operations following the same locking protocol.

A real simultaneous-user concurrency test should be performed using an isolated test database before I claim that concurrent execution has been verified.

## 14.1 Concurrency Verification Procedure

To verify concurrent booking protection, I would follow these steps:

1. Prepare an isolated PostgreSQL test database.
2. Create two independent authenticated booking requests.
3. Make both requests target the same room and overlapping dates.
4. Execute the requests concurrently.
5. Inspect the returned API responses.
6. Verify that the database contains only one active booking for the conflicting period.
7. Record the test results.

I would not use the production hotel database for destructive concurrency testing.

# 15. Deployment

After developing the frontend and backend, I deployed the two applications separately and configured them to communicate with each other.

I used Vercel to host the Next.js frontend, Render to host the Django backend, and Supabase to provide the database, authentication, and storage services.

## 15.1 Frontend Deployment

I deployed the Next.js frontend using Vercel.

My deployment configuration is:

| Item | Configuration |
|---|---|
| Source code repository | GitHub |
| Git branch | `main` |
| Frontend project directory | `frontend` |
| Hosting platform | Vercel |

The deployment process involved:

1. Pushing the project source code to GitHub.
2. Connecting the repository to Vercel.
3. Configuring frontend environment variables.
4. Setting the project root directory to `frontend`.
5. Building and deploying the application.
6. Verifying the deployed website.

## 15.2 Backend Deployment

I deployed the Django backend using Render.

My deployment configuration is:

| Item | Configuration |
|---|---|
| Source code repository | GitHub |
| Git branch | `main` |
| Backend project directory | `backend` |
| Hosting platform | Render |

The deployment process involved:

1. Pushing the project source code to GitHub.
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

For the production environment, I configured the application to use:

- HTTPS for communication.
- Supabase PostgreSQL for application data.
- Supabase Auth for authentication.
- Supabase Storage for hotel images.
- Vercel for frontend hosting.
- Render for backend hosting.
- GitHub for source code management.

I also ensured that the following configuration requirements were considered:

- Database credentials must remain private.
- Supabase authentication must work correctly.
- Django must accept requests from the deployed frontend.
- CORS settings must contain authorized frontend origins.
- Allowed hosts must be configured.
- Production environment variables must be correct.
- Protected endpoints must enforce authentication and permissions.
- File and image storage must work correctly.

## 15.4 Production URLs

I successfully deployed the Grand Hills Hotel Booking System using separate hosting platforms for the frontend and backend.

| Application | Hosting Platform | Production URL |
|---|---|---|
| Grand Hills Hotel Website | Vercel | https://grand-hills-hotel-booking-system.vercel.app/ |
| Django REST API | Render | https://grand-hills-hotel-backend.onrender.com |
| Database | Supabase | PostgreSQL |
| Authentication | Supabase | Supabase Auth |
| Source Code | GitHub | https://github.com/Niyogisubizo743/grand-hills-hotel-booking-system |

**Live Application:**

https://grand-hills-hotel-booking-system.vercel.app/

In my production deployment, the Next.js frontend communicates with the Django REST API through HTTPS requests.

The Django backend connects to Supabase PostgreSQL for hotel application data and uses Supabase Authentication to verify users.

# 16. Lecturer Demonstration Guide

In this section, I explain how I can demonstrate the main functionality of my project to my lecturer.

My demonstration will show how the frontend, backend, authentication service, and database work together.

## 16.1 Guest Booking Demonstration

I will demonstrate the guest booking process using the following steps:

1. I will open the Grand Hills Hotel website.
2. I will log in using a guest account.
3. I will search for available rooms.
4. I will select a room.
5. I will enter the booking dates and guest information.
6. I will submit the booking.
7. I will open the browser Network tab.
8. I will identify the Django booking API request.
9. I will inspect the request status and response.
10. I will open Supabase Table Editor.
11. I will verify that the booking has been saved in the database.

## 16.2 Receptionist Demonstration

I will demonstrate receptionist functionality by:

1. Logging in using a receptionist account.
2. Opening the receptionist dashboard.
3. Viewing the reservation created by the guest.
4. Confirming the reservation.
5. Demonstrating guest check-in.
6. Demonstrating guest check-out.
7. Showing payment management.

## 16.3 Overlapping Booking Demonstration

To demonstrate how I prevent conflicting reservations, I will:

1. Select a room with an existing active booking.
2. Submit another booking for overlapping dates.
3. Inspect the API response.
4. Show the HTTP 400 validation response.
5. Explain how I implemented the backend validation to prevent the conflicting reservation.

## 16.4 Administrator Demonstration

I will demonstrate administrator functionality by:

1. Logging in using an administrator account.
2. Opening the administrator dashboard.
3. Demonstrating room management.
4. Demonstrating booking management.
5. Demonstrating guest and staff management.
6. Demonstrating payment management.
7. Showing hotel settings and reports.

## 16.5 Automated Testing Demonstration

I will open the Django terminal and execute:

```powershell
python manage.py test
```

I will explain the test results and how I use automated testing to verify backend functionality and permissions.

# 17. Lecturer's Integration Question

**Question: Which tier talks to Supabase?**

**My explanation:**

In my project, I use Django as the main application layer responsible for hotel booking database operations.

The Next.js frontend sends HTTP requests to my Django REST API. Django receives these requests, validates the information, applies the business rules, and communicates with Supabase PostgreSQL to store and retrieve hotel application data.

For authentication, I integrated Supabase Auth. When a user logs in, Supabase provides an access token. The frontend sends this token to Django when making protected API requests. Django verifies the user's identity and checks their role and permissions before allowing the requested operation.

Therefore, in my architecture, Next.js communicates with Django for application operations, while Django handles the main hotel database operations through Supabase PostgreSQL. Supabase Auth separately manages user authentication.

**Evidence I can show during my presentation:**

- Browser Network tab to show frontend API requests.
- Django terminal request logs to show backend activity.
- Supabase Table Editor to show stored application records.
- Authentication request and response information to explain token-based authentication.

I will not expose the actual access token during the demonstration because it is sensitive authentication information.

# 18. Future Improvements

Although I have developed the main functionality of my hotel booking system, I have identified several areas that I can improve in the future.

These include:

- Performing real simultaneous-user concurrency testing.
- Adding more automated integration tests.
- Improving reporting and analytics.
- Enhancing production monitoring.
- Further optimizing application performance.
- Adding additional hotel management features.

These improvements would help me make the application more reliable, efficient, and suitable for more demanding hotel operations.

# 19. Conclusion

Through this project, I developed **Grand Hills Hotel**, a full-stack web-based hotel room booking and management system.

My main goal was to provide a platform that makes hotel reservations easier for guests while helping hotel staff manage daily operations more efficiently.

To achieve this, I integrated Next.js, Django REST Framework, Supabase PostgreSQL, Supabase Authentication, and Supabase Storage.

I implemented functionality for room availability searches, guest reservations, role-based dashboards, booking management, payment records, and hotel administration.

I also applied server-side validation, booking price calculation, and database transaction techniques to support reliable reservation management.

I deployed the frontend using Vercel and the backend using Render, with Supabase providing the database, authentication, and storage services.

Working on this project helped me apply my knowledge of full-stack web development, relational database management, REST API development, authentication, role-based access control, and software testing.

Overall, I achieved my main objective of developing and deploying a hotel booking system that demonstrates how different web technologies can work together to support hotel reservation and management operations.

---

# Project Author

| Item | Details |
|---|---|
| Student Name | Niyogisubizo Benoit |
| Registration Number | 223007262 |
| Institution | University of Rwanda |
| School | College of Business and Economics (CBE) |
| Department | Business Information Technology (BIT) |
| Academic Year | 2026-2027 |
| Project Title | Grand Hills Hotel - Hotel Room Booking System |
| Live Website | https://grand-hills-hotel-booking-system.vercel.app/ |
| GitHub Repository | https://github.com/Niyogisubizo743/grand-hills-hotel-booking-system |

---

**Developed by Niyogisubizo Benoit**  
University of Rwanda  
College of Business and Economics  
Department of Business Information Technology