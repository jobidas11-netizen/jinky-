# Quick Deploy Guide - Get Remindly Live in 5 Minutes! 🚀

## Step 1: Add Alarm Sound (Required)

Before deploying, add an alarm sound file:

1. **Option A: Use the generator**
   - Open `assets/create-simple-alarm.html` in your browser
   - Click "Generate & Download Alarm Sound"
   - Save as `alarm.mp3` in the `assets/` folder

2. **Option B: Download a sound**
   - Go to [freesound.org](https://freesound.org) or [pixabay.com/music](https://pixabay.com/music)
   - Search for "notification" or "alarm"
   - Download a short sound (1-3 seconds)
   - Save as `alarm.mp3` in the `assets/` folder

## Step 2: Deploy to Netlify (Easiest)

1. **Go to:** https://app.netlify.com/drop
2. **Drag and drop** your entire `to-do` folder
3. **Wait 30 seconds** - your site is live!
4. **Copy the URL** (e.g., `https://your-site.netlify.app`)

**That's it!** Your app is now live with:
- ✅ HTTPS (required for notifications)
- ✅ Working notifications
- ✅ Alarm sounds
- ✅ PWA installable

## Step 3: Test Notifications

1. **Visit your live site**
2. **Click "Allow"** when browser asks for notification permission
3. **Create a test task** with reminder in 1-2 minutes
4. **Wait** - you should see:
   - In-page modal
   - Browser notification
   - Alarm sound

## For Notifications Outside Browser (Like Facebook)

To get notifications when browser is closed, you need the push server:

1. **Deploy the server** (see `server/README.md`)
2. **Update client code** to subscribe to push notifications
3. **Set up VAPID keys** (see `server/README.md`)

**Note:** Basic notifications work when browser is open. Push notifications require a server for when browser is closed.

## Alternative Deploy Options

### Vercel (Also Easy)
```bash
npm i -g vercel
vercel
```

### GitHub Pages
1. Create GitHub repo
2. Upload files
3. Settings → Pages → Deploy

### Cloudflare Pages
1. Go to cloudflare.com/pages
2. Connect repo or upload files
3. Deploy

## Troubleshooting

**Notifications not working?**
- Must use HTTPS (all options above provide this)
- Allow notifications in browser
- Check browser console for errors

**Sound not playing?**
- Make sure `alarm.mp3` exists in `assets/` folder
- Some browsers need user interaction first
- Check browser console

**Need help?** See `DEPLOY.md` for detailed instructions.

---

**Ready?** Go to Netlify Drop and drag your folder! 🎉

