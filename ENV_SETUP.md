# Environment Variables Setup
## Backend Configuration

### Required Variables

#### DATABASE_URL
MySQL database connection string.
```
Format: mysql://username:password@host:port/database_name
Example: mysql://root:mypassword@localhost:3306/order_whatsapp
```

**Steps to set up:**
1. Create MySQL database:
   ```sql
   CREATE DATABASE order_whatsapp;
   ```
2. Update the connection string with your credentials

#### JWT_SECRET
Secret key for JWT token signing. **MUST be changed in production!**

**Generate a secure key:**
```bash
# Using OpenSSL
openssl rand -base64 32

# Or using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

**Minimum length:** 32 characters

#### JWT_EXPIRES_IN
Access token expiration time.
- Format: `15m` (15 minutes), `1h` (1 hour), `7d` (7 days)
- Default: `15m`

#### JWT_REFRESH_EXPIRES_IN
Refresh token expiration time.
- Format: `7d` (7 days)
- Default: `7d`

#### PORT
Backend server port.
- Default: `5000`
- Change if port is already in use

#### NODE_ENV
Environment mode.
- `development` - Development mode with detailed logging
- `production` - Production mode with minimal logging
- Default: `development`

#### CORS_ORIGIN
Frontend URL for CORS configuration.
- Development: `http://localhost:3000`
- Production: Your frontend domain (e.g., `https://app.yourdomain.com`)

### Optional Variables

#### WHATSAPP_API_KEY
API key for WhatsApp service provider (Twilio, MessageBird, etc.)
- Leave empty if only using click-to-call functionality
- Required if using WhatsApp API integration

#### WHATSAPP_API_URL
Base URL for WhatsApp API service.
- Twilio: `https://api.twilio.com`
- MessageBird: `https://rest.messagebird.com`
- Leave empty if not using API

#### WHATSAPP_DEFAULT_MESSAGE
Default message template for WhatsApp.
- This message will be pre-filled when opening WhatsApp
- Can be customized per order in the UI

#### LOG_LEVEL
Logging verbosity level.
- `error` - Only errors
- `warn` - Warnings and errors
- `info` - Info, warnings, and errors (recommended)
- `debug` - All logs including debug information
- Default: `info`

### Setup Instructions

1. **Copy the example file:**
   ```bash
   cp .env.example .env
   ```

2. **Edit `.env` file:**
   - Update `DATABASE_URL` with your MySQL credentials
   - Generate and set `JWT_SECRET`
   - Update `CORS_ORIGIN` if frontend runs on different port
   - Configure WhatsApp API if needed

3. **Verify configuration:**
   ```bash
   # Check if all required variables are set
   npm run dev
   ```

### Production Checklist

- [ ] `DATABASE_URL` points to production database
- [ ] `JWT_SECRET` is a strong, randomly generated key (32+ characters)
- [ ] `NODE_ENV` is set to `production`
- [ ] `CORS_ORIGIN` matches your production frontend URL
- [ ] `WHATSAPP_API_KEY` is configured if using WhatsApp API
- [ ] `.env` file is NOT committed to git (already in .gitignore)
- [ ] Environment variables are set on your hosting platform

### Security Notes

⚠️ **Never commit `.env` file to version control!**
- The `.env` file is already in `.gitignore`
- Use `.env.example` as a template
- In production, set environment variables through your hosting platform

### Troubleshooting

**Database connection errors:**
- Verify MySQL is running
- Check database credentials
- Ensure database exists
- Test connection: `mysql -u username -p -h host database_name`

**CORS errors:**
- Verify `CORS_ORIGIN` matches your frontend URL exactly
- Check for trailing slashes
- Ensure protocol matches (http vs https)

**JWT errors:**
- Verify `JWT_SECRET` is set and not empty
- Ensure secret is at least 32 characters
- Check token expiration settings

