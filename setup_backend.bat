@echo off
echo Setting up Django backend...
cd backend

echo Running migrations...
python manage.py migrate

echo Creating superuser (admin)...
python manage.py createsuperuser --noinput --username admin --email admin@example.com 2>nul
if %errorlevel% neq 0 (
    echo Superuser already exists or migration failed, continuing...
)

echo Starting Django development server...
python manage.py runserver

pause