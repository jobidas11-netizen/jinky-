# Test Ringtone Setup

## ✅ File Location Verified
- `assets/ringtone.mp3` is in place ✓

## How to Test

1. **Open the website** in your browser
2. **Open browser console** (F12 or Right-click → Inspect → Console)
3. **Check for these messages:**
   - "Ringtone audio preloaded" - confirms audio loaded
   - "Database initialized - data will persist locally" - confirms storage ready

4. **Create a test task:**
   - Click the + button
   - Add a task title
   - Set reminder time to 1-2 minutes from now
   - Click "Add Task"

5. **Wait for reminder:**
   - When reminder triggers, you should:
     - ✅ See in-page modal
     - ✅ See browser notification (if permission granted)
     - ✅ **Hear ringtone.mp3 play**

## Troubleshooting

### If ringtone doesn't play:

1. **Check browser console for errors:**
   - Look for audio loading errors
   - Check if file path is correct

2. **Verify file:**
   - Make sure `assets/ringtone.mp3` exists
   - File should be a valid MP3 format
   - File size should be reasonable (not too large)

3. **Check sound toggle:**
   - Make sure sound is enabled (🔊 icon in header)
   - If it shows 🔇, click it to enable

4. **Browser audio policy:**
   - Some browsers require user interaction before playing audio
   - Try clicking anywhere on the page first
   - Then test the reminder

5. **Test audio directly:**
   - Open browser console
   - Type: `document.getElementById('alarm-sound').play()`
   - This should play the ringtone immediately

## Expected Behavior

When a reminder triggers:
- Modal appears with task details
- Browser notification appears (if allowed)
- **Ringtone plays automatically** (if sound enabled)
- All three happen simultaneously

## File Path Check

The app looks for:
- `assets/ringtone.mp3` (primary)
- `assets/ringtone.ogg` (optional fallback)

Make sure the path is correct relative to your `index.html` file.

