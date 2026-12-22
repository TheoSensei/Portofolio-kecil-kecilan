# Portofolio

## Kontak: MongoDB Atlas dan email

Form kontak menyimpan pesan ke database `portofolio`, collection `pesan`, lalu mengirim notifikasi melalui Resend. Handler yang sama dipakai server lokal dan Vercel.

### Persiapan lokal

1. Gunakan Node.js 24 dan jalankan `npm install`.
2. Salin `.env.example` menjadi `.env`, lalu isi `MONGODB_URI`, `RESEND_API_KEY`, dan `CONTACT_EMAIL_TO`. Jangan commit `.env`.
3. Di Resend, verifikasi alamat penerima. Tanpa domain pengirim terverifikasi, aplikasi memakai alamat uji `onboarding@resend.dev`, yang hanya dapat mengirim ke penerima terverifikasi pada akun Resend.
4. Jalankan `npm run dev` dan buka alamat lokal yang dicetak server.

### Deploy ke Vercel

Tambahkan `MONGODB_URI`, `RESEND_API_KEY`, dan `CONTACT_EMAIL_TO` pada **Project Settings → Environment Variables** untuk environment yang akan digunakan, lalu deploy ulang. Jangan masukkan credential ke source code atau Git. `RESEND_FROM_EMAIL` bersifat opsional dan hanya boleh diisi setelah alamat/domain pengirim diverifikasi di Resend.

MongoDB Atlas harus menerima koneksi keluar dari server Vercel. Allowlist IP lokal hanya mengizinkan komputer lokal; Vercel memakai alamat keluar yang bisa berbeda/berubah. Gunakan static egress IP jika tersedia pada paket Vercel, atau atur Network Access Atlas sesuai strategi egress Vercel Anda. Jika fungsi mengembalikan 503 atau timeout, periksa **Vercel → Logs → Functions** dan status Network Access Atlas.

Koleksi dibuat otomatis ketika pesan pertama berhasil disimpan. Jika penyimpanan berhasil tetapi pengiriman email gagal, pesan tetap berada di database dan form memberi tahu pengguna agar tidak mengirim ulang pesan yang sama.

Uji perubahan dengan `npm run check` dan `npm test`.
