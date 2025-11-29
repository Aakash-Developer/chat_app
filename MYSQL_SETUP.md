# MySQL Database Setup

This application uses MySQL as the database. Follow these steps to set up your MySQL database.

## Prerequisites

- MySQL server installed and running
- MySQL command-line client or MySQL Workbench

## Step 1: Create the Database

Connect to MySQL and create the database:

```sql
CREATE DATABASE chat_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Or using MySQL command line:

```bash
mysql -u root -p -e "CREATE DATABASE chat_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

## Step 2: Configure .env File

Update your `backend/.env` file with MySQL credentials:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=chat_app
DB_USERNAME=root
DB_PASSWORD=your_mysql_password
```

Replace `your_mysql_password` with your actual MySQL root password (or create a dedicated user).

## Step 3: Create a Dedicated MySQL User (Recommended)

For better security, create a dedicated MySQL user:

```sql
CREATE USER 'chat_app_user'@'localhost' IDENTIFIED BY 'secure_password';
GRANT ALL PRIVILEGES ON chat_app.* TO 'chat_app_user'@'localhost';
FLUSH PRIVILEGES;
```

Then update your `.env`:

```env
DB_USERNAME=chat_app_user
DB_PASSWORD=secure_password
```

## Step 4: Test Connection

Test the database connection:

```bash
cd backend
php artisan db:show
```

Or you can try connecting with tinker:

```bash
php artisan tinker
>>> DB::connection()->getPdo();
```

If successful, you should see connection info without errors. If you see "Migration table not found" when running `migrate:status`, that's normal - proceed to Step 5 to run migrations.

## Step 5: Run Migrations

Once the database is configured, run the migrations:

```bash
php artisan migrate
```

**Note:** If you see "Migration table not found" error when checking status, that's normal for a fresh database. Running `php artisan migrate` will create the migrations table and all other tables.

This will create all the necessary tables:
- users
- messages
- threads
- message_attachments
- jobs (for queue)
- job_batches
- failed_jobs
- personal_access_tokens (for Sanctum)

## Troubleshooting

### Connection Refused
- Make sure MySQL server is running: `mysql -u root -p`
- Check if MySQL is listening on the correct port (default: 3306)
- Verify the host in `.env` (127.0.0.1 for localhost)

### Access Denied
- Verify username and password in `.env`
- Check MySQL user privileges
- Try connecting manually: `mysql -u your_username -p`

### Unknown Database
- Make sure you created the database first
- Check database name spelling in `.env`

### Character Set Issues
- Make sure database uses utf8mb4 encoding
- Check `DB_CHARSET` and `DB_COLLATION` in `config/database.php`

## Production Notes

For production environments:
1. Use strong passwords
2. Create dedicated database users with minimal required privileges
3. Enable SSL connections if possible
4. Use environment variables for sensitive credentials
5. Consider using connection pooling
6. Set up database backups regularly

