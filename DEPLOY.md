# Deploy Remindly to Production

This guide will help you deploy Remindly to a live website with working notifications and sounds.

## Quick Deploy Options

### Option 1: Netlify (Easiest - Recommended)

1. **Go to [Netlify Drop](https://app.netlify.com/drop)**
2. **Drag and drop** your entire `to-do` folder
3. **Done!** Your site is live at `https://your-site-name.netlify.app`

**For custom domain:**
- Go to Site settings → Domain management
- Add your custom domain

### Option 2: Vercel

1. **Install Vercel CLI:**
   ```bash
   npm i -g vercel
   ```

2. **In your project folder, run:**
   ```bash
   vercel
   ```

3. **Follow the prompts** - your site will be live in seconds!

### Option 3: GitHub Pages (Free)

1. **Create a GitHub repository**
2. **Upload all files** to the repository
3. **Go to Settings → Pages**
4. **Select your branch** and `/ (root)` folder
5. **Your site will be at:** `https://yourusername.github.io/repository-name`

### Option 4: Cloudflare Pages (Free)

1. **Go to [Cloudflare Pages](https://pages.cloudflare.com/)**
2. **Connect your GitHub repository** or upload files
3. **Deploy** - it's free and fast!

## Important: HTTPS Required

⚠️ **Notifications and Service Workers require HTTPS** (except localhost)

All the deployment options above provide HTTPS automatically:
- ✅ Netlify: HTTPS by default
- ✅ Vercel: HTTPS by default  
- ✅ GitHub Pages: HTTPS by default
- ✅ Cloudflare Pages: HTTPS by default

## Setting Up Alarm Sound

Before deploying, you need to add an alarm sound file:

1. **Get a sound file:**
   - Download a short alarm/notification sound (1-3 seconds)
   - Recommended: [freesound.org](https://freesound.org) or [pixabay.com/music](https://pixabay.com/music)
   - Search for "notification" or "alarm"

2. **Save the file:**
   - Save as `alarm.mp3` in the `assets/` folder
   - Optional: Also save as `alarm.ogg` for better browser support

3. **Or use the generator:**
   - Open `assets/generate-icons.html` in your browser
   - This will help you create placeholder icons

## Setting Up Push Notifications (For Notifications Outside Browser)

To get notifications when the browser is closed (like Facebook), you need to set up the push notification server.

### Step 1: Deploy the Main App

Deploy your Remindly app using one of the options above.

### Step 2: Set Up Push Server

1. **Deploy the server** (from `/server` folder) to:
   - Heroku (free tier available)
   - Railway
   - Render
   - DigitalOcean
   - Any Node.js hosting

2. **Generate VAPID keys:**
   ```bash
   cd server
   npm install
   npx web-push generate-vapid-keys
   ```

3. **Update `server/server.js`** with your VAPID keys

4. **Deploy the server** and note the URL (e.g., `https://your-server.herokuapp.com`)

### Step 3: Update Client Code

Add push notification subscription code to `app.js` (see `server/README.md` for details)

## Testing After Deployment

1. **Visit your live site**
2. **Allow notifications** when prompted
3. **Create a test task** with a reminder 1-2 minutes in the future
4. **Wait for the reminder** - you should see:
   - ✅ In-page modal notification
   - ✅ Browser/system notification
   - ✅ Alarm sound (if file is added)

## Troubleshooting

### Notifications Not Working
- ✅ Make sure you're using HTTPS (not HTTP)
- ✅ Check browser notification permissions
- ✅ Some browsers require user interaction before allowing notifications
- ✅ Check browser console for errors

### Sound Not Playing
- ✅ Make sure `alarm.mp3` exists in `assets/` folder
- ✅ Some browsers require user interaction before playing audio
- ✅ Check browser console for errors

### Service Worker Not Working
- ✅ Must be served over HTTPS (or localhost)
- ✅ Check browser console for service worker errors
- ✅ Clear browser cache and reload

## Need Help?

- Check the main `README.md` for detailed documentation
- Review browser console for errors
- Ensure all files are uploaded correctly
- Verify HTTPS is enabled on your deployment

---

**Ready to deploy?** Choose one of the options above and get your Remindly app live in minutes! 🚀

