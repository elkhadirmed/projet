@echo off
echo Setting up Django database...
cd backend

echo Running migrations...
python manage.py migrate

echo Creating superuser (admin)...
echo Please create a superuser account when prompted:
echo Username: admin
echo Email: admin@example.com
echo Password: (choose a password)
python manage.py createsuperuser

echo Database setup complete!
echo.
echo Now run 'run_backend.bat' to start the Django server.
pause