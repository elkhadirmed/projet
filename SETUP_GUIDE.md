# Stagiaires Dashboard Setup Guide

## Overview
This guide will help you set up and run the Stagiaires Dashboard application, which includes a Django backend API and a React frontend with data visualization.

## Prerequisites
- Python 3.8+ installed
- Node.js and npm installed
- MySQL database server running (or you can modify settings.py to use SQLite)

## Quick Setup

### 1. Database Setup
Run the database setup script:
```bash
setup_database.bat
```

This will:
- Run Django migrations to create database tables
- Create a superuser account for admin access

**Note:** When prompted for superuser creation:
- Username: `admin`
- Email: `admin@example.com` 
- Password: Choose any password you prefer

### 2. Start Backend Server
Run the backend server:
```bash
run_backend.bat
```

This starts the Django development server on `http://localhost:8000`

### 3. Start Frontend Server
In a new terminal window, start the frontend:
```bash
cd frontend
npm run dev
```

This starts the React development server on `http://localhost:5173`

## Manual Setup (Alternative)

### Backend Setup
```bash
cd backend
python manage.py migrate
python manage.py createsuperuser  # Create admin user
python manage.py runserver 8000
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## Accessing the Application

1. **Frontend Dashboard**: Open `http://localhost:5173` in your browser
2. **Admin Login**: Use the superuser credentials you created
3. **Django Admin**: Visit `http://localhost:8000/admin` for database management

## Troubleshooting

### Network Error on Login
If you get "Network error" when trying to log in:
1. Ensure the backend server is running on port 8000
2. Check that CORS settings in `backend/backend/settings.py` include your frontend port (5173)
3. Verify your database connection settings in `settings.py`

### Database Issues
If you encounter database errors:
1. Check that MySQL server is running
2. Verify database credentials in `backend/backend/settings.py`
3. Try running migrations again: `python manage.py migrate`

### Frontend Issues
If the frontend won't start:
1. Ensure Node.js and npm are installed
2. Run `npm install` in the frontend directory
3. Check that port 5173 is not already in use

## Features

### Dashboard Charts
- **Pie Chart**: Stagiaires distribution by category (OFFICIER, ODR, EODR)
- **Bar Chart**: Stagiaires count by stage
- **Duration Chart**: Stage durations in days
- **Timeline Chart**: Visual stage timeline

### Stage Management
- View all stages with details
- Add new stages
- Edit existing stages
- Delete stages
- Automatic duration calculation

## File Structure
```
projet/
├── backend/           # Django backend API
│   ├── api/          # Models and views
│   └── backend/      # Django settings
├── frontend/         # React frontend
│   ├── src/          # React components
│   └── public/       # Static assets
├── setup_database.bat # Database setup script
├── run_backend.bat    # Backend server script
└── SETUP_GUIDE.md    # This file
```

## Support
If you continue to experience issues, check the browser console and terminal output for specific error messages.