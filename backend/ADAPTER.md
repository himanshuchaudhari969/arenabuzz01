# YouTube adapter

Tournament ke YouTube live stream se kill feed padh ke, website pe kills aur placements khud daalta hai.
Admin panel backup rehta hai: adapter se galti ho toh panel se **Undo** ya hath se theek karo.

## Kaise kaam karta hai
1. Har 2 second mein stream ki ek picture leta hai (`yt-dlp` + `ffmpeg`).
2. Sirf kill feed wala box kaat ke OCR se text padhta hai (`tesseract.js`).
3. Text mein players ke IGN dhoondhta hai (thodi spelling galti chalti hai): pehla naam = killer, doosra = victim.
4. Backend ke admin API pe kill bhejta hai (`source: "api"`). Website Socket.io se turant update hoti hai.
5. Koi team poori mar gayi toh uski placement khud daalta hai. Aakhri team ko #1.

**Knock wali lines chhod deta hai** (knock = elimination nahi). Knocks, revives aur recalls abhi adapter nahi padhta: unhe panel se daalo (Knock K, Recall R). Zone deaths bhi nahi pakadta: unhe panel se daalo.
Jo line pakki nahi padh paata, terminal mein `CHECK BY HAND` dikhata hai.

## Step 1: tools install (sirf ek baar)
PowerShell mein:
```powershell
winget install yt-dlp.yt-dlp
winget install Gyan.FFmpeg
```
PowerShell band karke dobara kholo, phir check karo: `yt-dlp --version` aur `ffmpeg -version`.

`.env` mein ye line daalo (live site ke liye):
```
ADAPTER_API_URL=https://arenabuzz01.onrender.com
```

## Step 2: match taiyaar karo
1. Admin panel mein match kholo aur **Start** dabao.
2. Address bar se match id copy karo: `/admin/matches/<YE_ID>`.
3. Players ke IGN website mein wahi rakho jo stream pe dikhte hain. Adapter naam se hi pehchanta hai.

## Step 3: kill feed ka box dhoondho (har broadcast ke liye ek baar)
```powershell
cd backend
npm run adapter -- --snapshot --url "YOUTUBE_LINK"
```
`adapter-snapshot.png` banegi. Use **Paint** mein kholo. Kill feed ke box ke upar-left kone pe mouse rakho: neeche-left mein `x, y` dikhega. Phir box ki chaudai (width) aur unchai (height) dekho.
Ye 4 numbers `--crop x,y,width,height` mein jaayenge. Box thoda bada rakho, chhota nahi.

## Step 4: pehle test (kuch save nahi hota)
```powershell
npm run adapter -- --match MATCH_ID --url "YOUTUBE_LINK" --crop 900,120,370,200 --dry-run
```
Admin password poochega. Terminal mein `KILL (dry run) A → B` dikhe aur sahi lage, toh Ctrl+C dabao.

## Step 5: asli match
```powershell
npm run adapter -- --match MATCH_ID --url "YOUTUBE_LINK" --crop 900,120,370,200
```
Match chalte waqt terminal khula rakho. Saath mein admin panel bhi khula rakho:
- Galat kill aaye → panel mein **Undo**.
- `CHECK BY HAND` wali line → panel se hath se daalo.
- Match khatam → panel se **Finish**, phir damage pehle ki tarah daalo. Adapter khud ruk jaata hai.

## Dhyan rakho
- Adapter **apne laptop pe** chalao. Render free server pe nahi chalega (chhota hai, aur YouTube cloud servers ko rok deta hai).
- Laptop ka internet aur stream dono chalte rehne chahiye. 2 second se kam mat karo.
- Har tournament ka overlay alag hota hai: naya broadcast = Step 3 dobara.
- Ek saved picture pe test: `npm run adapter -- --match MATCH_ID --image feed.png`

## Files
`src/adapters/youtube/`: `run.js` (command), `frames.js` (stream → picture), `ocr.js` (picture → text),
`killFeed.js` (text → kills), `placements.js` (kaunsi team kis number pe), `apiClient.js` (backend se baat).
Tests: `test/youtubeAdapter.test.js`.
