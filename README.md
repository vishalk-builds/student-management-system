# Student Management System

A web-based Student Management System developed to simplify student record management through an interactive admin dashboard.

## Overview

The Student Management System allows administrators to manage student information, maintain records, and view student statistics through a centralized dashboard.

## Features

- Admin authentication and logout
- Secure password hashing
- Dashboard with student statistics
- Add new student records
- Edit existing student details
- Delete student records
- Search students by name, email, or department
- Student analytics and department statistics
- Responsive user interface
- MySQL database integration

## Technologies Used

### Frontend
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js

### Database
- MySQL

### Tools
- Visual Studio Code
- Git
- GitHub
- MySQL Workbench

## Project Structure

```text
Student Management System/
│
├── backend/
│   ├── config/
│   ├── middleware/
│   ├── routes/
│   ├── scripts/
│   └── server.js
│
├── frontend/
│   ├── assets/
│   ├── css/
│   ├── js/
│   ├── analytics.html
│   ├── dashboard.html
│   ├── index.html
│   └── login.html
│
├── .env
├── .gitignore
├── package.json
├── package-lock.json
├── student_management.sql
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/vishalk-builds/student-management-system.git
```

### 2. Navigate to the Project Directory

```bash
cd student-management-system
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure the Database

- Open MySQL Workbench.
- Create a database named `student_management`.
- Import or execute the `student_management.sql` file.
- Configure your database connection using the `.env` file.

### 5. Configure Environment Variables

Create a `.env` file in the project root and configure the required values according to your backend configuration.

Do not upload your `.env` file or expose database credentials.

### 6. Start the Application

```bash
node backend/server.js
```

### 7. Open the Application

Visit:

```text
http://localhost:3000
```

## Database

The application uses MySQL to store student information and administrator account details.

## Application Screenshots

<table>
  <tr>
    <td align="center">
      <strong>1. Home Page</strong><br>
      <img src="screenshots/01-home.png" width="100%" alt="StudentHub Home Page">
    </td>
    <td align="center">
      <strong>2. Admin Login</strong><br>
      <img src="screenshots/02-login.png" width="100%" alt="StudentHub Admin Login">
    </td>
  </tr>
  <tr>
    <td align="center">
      <strong>3. Admin Dashboard</strong><br>
      <img src="screenshots/03-dashboard.png" width="100%" alt="StudentHub Admin Dashboard">
    </td>
    <td align="center">
      <strong>4. Student Management</strong><br>
      <img src="screenshots/04-student-management.png" width="100%" alt="Student Management">
    </td>
  </tr>
  <tr>
    <td align="center">
      <strong>5. Analytics Overview</strong><br>
      <img src="screenshots/05-analytics.png" width="100%" alt="Analytics Overview">
    </td>
    <td align="center">
      <strong>6. Analytics Details</strong><br>
      <img src="screenshots/06-analytics-details.png" width="100%" alt="Analytics Details">
    </td>
  </tr>
</table>

## Future Improvements

- Role-based access control
- Student profile management
- Export student records to Excel and PDF
- Improved dashboard analytics
- Cloud deployment

## Author

**Vishal K**

Computer Science and Engineering

GitHub: [vishalk-builds](https://github.com/vishalk-builds)