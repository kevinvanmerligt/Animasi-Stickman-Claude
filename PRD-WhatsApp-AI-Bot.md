# PRD: WhatsApp AI Bot (self-hosted di laptop)

Dokumen ini dibaca oleh AI coding agent (Antigravity) dan manusia. Ikuti urutan bagian. Kalau ada konflik, bagian "Keputusan Teknis" dan "Aturan untuk AI Agent" menang.

## 1. Ringkasan

Bot WhatsApp yang membalas pesan masuk memakai LLM. Semua jalan di laptop pemilik (server sendiri). Data percakapan disimpan di PostgreSQL. Bahasa: JavaScript (Node.js).

## 2. Tujuan dan Non-Tujuan

Tujuan MVP:
- Terima pesan teks pribadi di WhatsApp, balas otomatis lewat LLM.
- Ingat konteks percakapan per kontak (riwayat tersimpan di PostgreSQL).
- System prompt bisa diubah tanpa deploy ulang.
- Jalan stabil 24 jam di laptop, hidup lagi sendiri setelah restart.

Bukan tujuan MVP:
- Grup, voice note, gambar, dokumen.
- Broadcast massal atau pesan promosi ke kontak yang belum chat duluan.
- Dashboard web.
- Multi-nomor.

## 3. Keputusan Teknis

| Area | Pilihan | Alasan |
|---|---|---|
| Runtime | Node.js LTS terbaru (minimal 22) | Baileys hanya jalan di Node. Bun gagal saat bundling. |
| Library WhatsApp | `@whiskeysockets/baileys` v7 | WebSocket langsung, tanpa Chromium, hemat sekitar 0.5 GB RAM dibanding `whatsapp-web.js`. |
| HTTP server | Tidak perlu di MVP | Baileys memakai koneksi keluar. Tidak ada webhook publik. |
| Database | PostgreSQL 16+ lewat paket `postgres` (porsager) | Cepat, tanpa ORM, query SQL langsung. |
| Antrean | Antrean in-memory per JID | Satu pesan diproses satu per satu per kontak. Tanpa Redis. |
| Logging | `pino` | Cepat, JSON log. |
| Proses manager | PM2 | Restart otomatis kalau crash. |
| LLM | Satu fungsi `generateReply()` di `src/llm.js` | Provider diganti lewat `.env` tanpa menyentuh bagian lain. |
| Config | `.env` dibaca lewat `process.loadEnvFile()` | Tanpa dependency tambahan. |

Dependency yang diizinkan: `@whiskeysockets/baileys`, `postgres`, `pino`, SDK provider LLM yang dipilih, `qrcode-terminal`. Tambah lain hanya kalau ada alasan tertulis.

## 4. Risiko yang Harus Diketahui

1. **Risiko banned.** Baileys adalah library tidak resmi. WhatsApp bisa memblokir nomor, termasuk untuk bot yang hanya membalas. Pakai nomor cadangan, jangan nomor utama atau nomor bisnis yang dipakai pelanggan.
2. **Jalur resmi.** WhatsApp Cloud API (Meta) tidak ada risiko banned, tapi butuh akun Business, template pesan, dan webhook publik (di laptop berarti Cloudflare Tunnel). Layer `src/whatsapp.js` dibuat sebagai adapter supaya bisa diganti ke Cloud API nanti tanpa ubah `handler.js`.
3. **Laptop bukan server.** Sleep, mati listrik, Wi-Fi putus, dan update otomatis akan mematikan bot. Lihat bagian Operasional.

Aturan pengaman bot (wajib):
- Balas hanya ke kontak yang chat lebih dulu. Dilarang kirim pesan pertama ke nomor yang belum pernah chat.
- Jeda balasan 2 sampai 6 detik acak, tampilkan status "mengetik" selama jeda.
- Maksimal 20 balasan per kontak per jam. Lewat batas, abaikan sampai jam berikutnya.
- Hormati opt-out: kalau kontak kirim "stop", set `opted_out = true` dan jangan balas lagi.

## 5. Arsitektur

```
HP (nomor bot) <-> WhatsApp <-> Baileys socket (src/whatsapp.js)
                                      |
                              handler.js (filter, dedupe, antrean per JID)
                               |                  |
                          db.js (PostgreSQL)   llm.js (API LLM)
```

Alur satu pesan:
1. Baileys menerima event `messages.upsert`.
2. `handler.js` membuang: pesan dari diri sendiri, grup (JID berakhir `@g.us`), status broadcast, pesan non-teks.
3. Insert ke tabel `messages` dengan `wa_message_id` unik. Kalau duplikat, berhenti.
4. Cek `opted_out` dan batas rate limit.
5. Masukkan ke antrean JID tersebut.
6. Ambil 20 pesan terakhir kontak, susun prompt (system prompt dari `bot_settings` + riwayat).
7. Panggil `generateReply()`.
8. Kirim presence "composing", tunggu jeda acak, kirim balasan.
9. Simpan balasan dengan `direction = 'out'`.

## 6. Struktur Direktori

```
wa-bot/
  package.json
  .env.example
  ecosystem.config.cjs        # konfigurasi PM2
  migrations/
    001_init.sql
  scripts/
    migrate.js                # jalankan semua file di migrations/ berurutan
  src/
    index.js                  # entry point, sambung DB lalu WhatsApp
    config.js                 # baca dan validasi env
    db.js                     # koneksi dan query
    whatsapp.js               # Baileys: connect, reconnect, send, event
    handler.js                # logika pesan masuk
    llm.js                    # generateReply(history, systemPrompt)
  test/
    handler.test.js           # pakai node:test bawaan
  auth/                       # session Baileys (di .gitignore)
```

## 7. Skema Database

```sql
-- migrations/001_init.sql
CREATE TABLE IF NOT EXISTS contacts (
  jid        text PRIMARY KEY,
  name       text,
  opted_out  boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS messages (
  id            bigserial PRIMARY KEY,
  wa_message_id text UNIQUE NOT NULL,
  jid           text NOT NULL REFERENCES contacts(jid),
  direction     text NOT NULL CHECK (direction IN ('in','out')),
  body          text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_jid_created_idx ON messages (jid, created_at DESC);

CREATE TABLE IF NOT EXISTS bot_settings (
  key   text PRIMARY KEY,
  value text NOT NULL
);
INSERT INTO bot_settings (key, value)
VALUES ('system_prompt', 'Kamu asisten ramah. Jawab singkat dalam bahasa yang dipakai lawan bicara.')
ON CONFLICT DO NOTHING;
```

Ubah system prompt dengan `UPDATE bot_settings SET value = '...' WHERE key = 'system_prompt';`. Bot membaca nilai ini setiap pesan, jadi tidak perlu restart.

## 8. Environment Variables

```
DATABASE_URL=postgres://user:pass@localhost:5432/wabot
LLM_PROVIDER=anthropic          # anthropic | openai | gemini | ollama
LLM_API_KEY=
LLM_MODEL=
HISTORY_LIMIT=20
MAX_REPLIES_PER_HOUR=20
REPLY_DELAY_MIN_MS=2000
REPLY_DELAY_MAX_MS=6000
LOG_LEVEL=info
```

`.env` masuk `.gitignore`. Hanya `.env.example` yang di-commit.

## 9. Fitur MVP dan Acceptance Criteria

| # | Fitur | Selesai kalau |
|---|---|---|
| F1 | Login WhatsApp | QR muncul di terminal saat pertama jalan. Setelah scan, restart proses tidak minta QR lagi. |
| F2 | Reconnect | Putus Wi-Fi 1 menit lalu nyala, bot tersambung lagi sendiri tanpa intervensi. Kalau logout dari HP, bot berhenti dan log menyuruh hapus folder `auth/`. |
| F3 | Balas teks | Kirim "halo" dari HP lain, bot membalas dalam 15 detik. |
| F4 | Konteks | Bot menjawab pertanyaan lanjutan yang merujuk pesan sebelumnya. |
| F5 | Dedupe | Pesan yang sama tidak pernah dibalas dua kali, termasuk setelah restart. |
| F6 | Abaikan grup | Pesan dari grup tidak masuk database dan tidak dibalas. |
| F7 | Rate limit | Pesan ke-21 dalam satu jam dari kontak yang sama tidak dibalas. |
| F8 | Opt-out | Kirim "stop", bot berhenti membalas kontak itu. |
| F9 | Ganti prompt | Ubah `system_prompt` di DB, balasan berikutnya mengikuti prompt baru. |
| F10 | Error LLM | API LLM error atau timeout 30 detik: bot kirim "Maaf, lagi ada gangguan. Coba lagi sebentar." sekali, lalu log error. Bot tidak crash. |

## 10. Operasional di Laptop

Asumsi Windows. Beri tahu kalau Linux, bagian ini diganti.

- Power plan: jangan pernah Sleep saat dicolokkan. Aksi tutup layar: "Do nothing". Laptop selalu tercolok charger.
- Matikan restart otomatis Windows Update di jam aktif, atau jadwalkan malam hari.
- Jalankan lewat PM2: `pm2 start ecosystem.config.cjs`, lalu auto-start saat boot (Task Scheduler atau NSSM di Windows).
- Backup: `pg_dump` harian ke folder lain atau drive eksternal. Folder `auth/` ikut dibackup.
- Monitoring minimum: `pm2 logs` dan satu perintah cek `pm2 status`.

## 11. Rencana Kerja

| Fase | Isi | Estimasi |
|---|---|---|
| 0 | Install Node LTS, PostgreSQL, PM2. Buat database `wabot`. Siapkan nomor cadangan. | 1 jam |
| 1 | Scaffold proyek, `.env`, migrasi, koneksi DB, `config.js`. | 1 jam |
| 2 | `whatsapp.js`: login QR, reconnect, kirim dan terima teks. Uji echo bot. (F1, F2) | 2 jam |
| 3 | `handler.js` + `db.js`: filter, dedupe, simpan pesan, antrean per JID. (F5, F6) | 2 jam |
| 4 | `llm.js`: satu provider, riwayat, system prompt dari DB. (F3, F4, F9, F10) | 2 jam |
| 5 | Pengaman: jeda, presence, rate limit, opt-out. (F7, F8) | 1 jam |
| 6 | PM2, auto-start, backup, tes `node --test`. | 2 jam |

Urutan wajib. Jangan lanjut ke fase berikutnya sebelum acceptance criteria fase sekarang lolos.

## 12. Fase Setelah MVP (jangan dikerjakan sekarang)

- Balas gambar dan voice note (transkripsi).
- Tool calling: cek stok atau harga dari database (cocok untuk klien kasir/stok CGS).
- Pencarian dokumen dengan `pgvector`.
- Pindah ke WhatsApp Cloud API untuk nomor bisnis resmi.
- Halaman admin kecil untuk edit prompt dan baca percakapan.

## 13. Aturan untuk AI Agent

1. Kerjakan satu fase per sesi. Tulis ringkasan perubahan di akhir.
2. Pilih perubahan terkecil yang menyelesaikan tugas. Dilarang menambah abstraksi, framework, atau opsi konfigurasi yang tidak diminta.
3. Pakai ESM (`"type": "module"`), `async/await`, tanpa TypeScript.
4. SQL ditulis langsung dengan parameter (`sql\`...${val}\``). Dilarang menyusun SQL dengan string concat.
5. Jangan pernah log isi pesan pengguna di level `info`. Hanya JID dan panjang pesan.
6. Jangan hardcode kunci API. Semua dari `.env`.
7. Shortcut yang sengaja diambil diberi komentar `shortcut: <batasnya>, <kapan di-upgrade>`. Contoh yang sudah disetujui: session Baileys disimpan di file (`useMultiFileAuthState`), antrean in-memory hilang saat restart.
8. Setiap logika baru yang tidak sepele punya satu tes di `test/`.
9. Kalau spesifikasi ambigu, berhenti dan tanya pemilik. Jangan menebak.

## 14. Pertanyaan Terbuka (jawab sebelum Fase 4)

1. Provider LLM mana: Claude, OpenAI, Gemini, atau model lokal lewat Ollama di laptop?
2. Bot ini untuk apa: asisten umum, CS toko, atau produk CGS? Jawabannya menentukan isi system prompt.
3. Nomor cadangan sudah ada?
4. Laptop pakai Windows atau Linux, dan RAM berapa?
