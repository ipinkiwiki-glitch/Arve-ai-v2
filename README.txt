ARVE AI V2 — ANDROID-FRIENDLY SETUP
===================================

File ini bisa diurus lewat HP Android. Tidak perlu laptop, tetapi proses deploy tetap memerlukan browser, akun GitHub, dan Render.

MODEL AI
- Default: openai/gpt-oss-120b melalui Groq API.
- Model ini open-weight/open model; inferensi berjalan di server Groq.
- Free plan memiliki batas request/token per model dan bisa berubah. Bukan tanpa batas.
- Buat API key di https://console.groq.com/keys
- Jangan pernah menaruh API key di HTML, screenshot, atau repo publik.

STRUKTUR
- server.js           backend Node.js dan endpoint AI
- public/index.html   tampilan ARVE AI
- package.json        dependensi
- .env.example        contoh variabel rahasia

DEPLOY DARI HP (GAMBARAN)
1. Ekstrak ZIP dengan ZArchiver.
2. Buat repository baru di GitHub melalui browser.
3. Upload isi folder proyek ke repo dengan struktur folder tetap:
   server.js
   package.json
   public/index.html
   (JANGAN upload .env, API key, atau service account JSON.)
4. Di Render, buat New > Web Service dan hubungkan repo GitHub.
5. Build Command: npm install
   Start Command: npm start
6. Di Environment Render, tambahkan:
   GROQ_API_KEY = API key dari Groq
   GROQ_MODEL = openai/gpt-oss-120b
   DEV_AUTH_BYPASS = false
7. Konfigurasi Firebase Auth seperti langkah di bawah, lalu isi FIREBASE_SERVICE_ACCOUNT_JSON.
8. Deploy. Render memberikan URL publik.

GOOGLE LOGIN / FIREBASE
1. Buat project di https://console.firebase.google.com/
2. Tambahkan Web App dan salin firebaseConfig ke public/index.html.
3. Authentication > Sign-in method: aktifkan Google dan Email/Password.
4. Authentication > Settings > Authorized domains: tambahkan domain Render.
5. Project settings > Service accounts > Generate new private key.
6. Salin seluruh isi JSON service account sebagai satu baris ke Environment Render:
   FIREBASE_SERVICE_ACCOUNT_JSON = {"type":"service_account",...}
7. Simpan. Jangan pernah memasukkan service account JSON ke GitHub.
8. Deploy ulang.

TES LOKAL
- Salin .env.example menjadi .env dan isi GROQ_API_KEY.
- DEV_AUTH_BYPASS=true hanya untuk tes lokal.
- Jalankan npm install lalu npm start dan buka http://localhost:3000.

KEAMANAN
- Jangan deploy publik dengan DEV_AUTH_BYPASS=true: itu mematikan kewajiban login.
- Jangan commit API key atau kredensial Firebase.
- Tambahkan pembatasan penggunaan/rate limit sebelum membuka layanan untuk banyak orang.
- Hosting gratis dapat tidur saat tidak aktif dan memiliki batas resource.
