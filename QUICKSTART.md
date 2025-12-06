# Quick Start Guide

Get Remindly up and running in 5 minutes!

## Step 1: Add Icons and Alarm Sound

### Icons
1. Open `assets/generate-icons.html` in your browser
2. Click "Download All Icons"
3. Move the downloaded PNG files to the `assets/` folder
4. Or create your own icons (see `assets/README.md`)

### Alarm Sound
1. Get a short alarm/notification sound (1-3 seconds)
2. Save it as `alarm.mp3` in the `assets/` folder
3. See `assets/create-alarm-sound.md` for more options

## Step 2: Run Locally

### Option A: Simple HTTP Server (Recommended)
```bash
# Using Python
python -m http.server 8000

# Using Node.js
npx http-server -p 8000

# Using PHP
php -S localhost:8000
```

Then open: `http://localhost:8000`

### Option B: Direct File
Just open `index.html` in your browser (some features may be limited)

## Step 3: Grant Permissions

When you first open the app:
1. Allow notifications when prompted
2. The app will work without notifications, but reminders won't show system alerts

## Step 4: Start Using!

1. **Add a task**: Enter a title and optionally set a due date/time
2. **Set a reminder**: Choose a date and time for your reminder
3. **Wait for reminder**: When the time comes, you'll see:
   - An in-page modal notification
   - A system notification (if permission granted)
   - An alarm sound (if enabled)

## Testing Reminders Quickly

1. Create a new task
2. Set the due time to 1-2 minutes in the future
3. Wait and watch for the reminder!

## Deploy to Production

See `README.md` for deployment instructions to:
- Netlify (drag & drop)
- Vercel (one command)
- GitHub Pages (free hosting)
- Any static host

## Need Help?

- Check `README.md` for detailed documentation
- Review `CHANGELOG.md` for all features
- Check browser console for errors
- Verify all files are in the correct locations

## Optional: Push Notifications

For background notifications when the browser is closed:
1. See `server/README.md` for setup
2. Requires Node.js and VAPID keys
3. Not required for basic functionality

---

**That's it!** You're ready to use Remindly. 🎉

