# 🔐 Secure File Proxy Storage

> Got this idea from a client project where we used Google Drive as a proxy file server — files were stored there but needed to be encrypted and accessed through a controlled API layer. Turned that pattern into a clean, reusable open-source system.

A privacy-focused file storage proxy that **encrypts files before uploading** them to cloud storage providers like Google Drive, AWS S3, or local disk. Files are always encrypted at rest and can only be decrypted via authenticated API access.

---

## 🚀 Features

- 🔒 AES-256-GCM encryption before any file leaves the server
- ☁️ Pluggable storage adapters — S3, Google Drive, or local filesystem
- 🔑 JWT-based API authentication
- 📦 In-memory streaming — no plaintext files written to disk
- 🧾 File metadata tracking (owner, size, SHA-256 checksum)
- ⚡ Lightweight REST API with Express
- 🐳 Docker + Docker Compose ready

---

## 🏗️ Architecture

```
Client
  │
  ▼
API Server (Express)
  │
  ├── Auth Middleware (JWT)
  │
  ├── Encrypt Service (AES-256-GCM)   ← file never stored plaintext
  │
  └── Storage Adapter ──► S3 / Google Drive / Local
                │
                ▼
         Metadata (PostgreSQL)
```

---

## ⚙️ Tech Stack

| Layer       | Technology                          |
|-------------|-------------------------------------|
| Runtime     | Node.js 18+                         |
| Framework   | Express                             |
| Encryption  | Node.js `crypto` — AES-256-GCM      |
| Storage     | AWS S3 · Google Drive · Local FS    |
| Database    | PostgreSQL 16 (`pg`)                |
| Auth        | JWT (jsonwebtoken)                  |
| Upload      | Multer (memory storage)             |
| Container   | Docker + Docker Compose             |

---

## 📂 Project Structure

```
secure-file-proxy/
│
├── src/
│   ├── controllers/
│   │   └── fileController.js    # upload / download / list / delete
│   ├── services/
│   │   ├── encryptService.js    # AES-256-GCM encrypt & decrypt
│   │   └── storageService.js    # S3 / local storage adapter
│   ├── models/
│   │   └── File.js              # PostgreSQL query helpers
│   ├── routes/
│   │   └── fileRoutes.js
│   ├── middleware/
│   │   └── auth.js              # JWT verification
│   └── utils/
│       └── logger.js
│
├── config/
│   ├── db.js                    # PostgreSQL connection pool + schema init
│   └── storage.js               # S3 client setup
│
├── uploads/                     # local storage fallback (gitignored)
├── docker/
│   └── Dockerfile
├── docker-compose.yml
├── .env.example
├── .gitignore
├── package.json
└── app.js
```

---

## 🔐 How Encryption Works

1. Client POSTs a file to `/api/files/upload`
2. File is received in memory (never written to disk in plaintext)
3. A unique AES-256-GCM key + IV is generated per file
4. File buffer is encrypted; auth tag is prepended to the ciphertext
5. Encrypted blob is uploaded to the configured storage backend
6. Encryption key is stored in PostgreSQL (swap for AWS KMS in production)
7. On download, the encrypted blob is fetched and decrypted on the fly before streaming to the client

---

## 📡 API Endpoints

All endpoints require `Authorization: Bearer <token>` header.

| Method | Path              | Description                        |
|--------|-------------------|------------------------------------|
| POST   | `/api/files/upload` | Upload and encrypt a file         |
| GET    | `/api/files`        | List files owned by the caller    |
| GET    | `/api/files/:id`    | Download and decrypt a file       |
| DELETE | `/api/files/:id`    | Delete a file from storage + DB   |
| GET    | `/health`           | Health check                      |

### Upload Example

```bash
curl -X POST http://localhost:3000/api/files/upload \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "file=@/path/to/document.pdf"
```

### Download Example

```bash
curl -X GET http://localhost:3000/api/files/FILE_UUID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  --output document.pdf
```

---

## 🛠️ Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 13+ instance (or use Docker Compose — it includes one)
- AWS S3 bucket **or** leave `STORAGE_TYPE=local` for local filesystem

### Install

```bash
git clone https://github.com/IamTIqbal/secure-file-proxy.git
cd secure-file-proxy
npm install
cp .env.example .env
# edit .env — set DATABASE_URL and JWT_SECRET at minimum
npm start
```

### Development

```bash
npm run dev   # uses nodemon for auto-reload
```

---

## 🐳 Run with Docker

```bash
# Build and start app + PostgreSQL
docker-compose up --build

# App available at http://localhost:3000
```

Or build standalone:

```bash
docker build -f docker/Dockerfile -t secure-file-proxy .
docker run -p 3000:3000 --env-file .env secure-file-proxy
```

---

## 🧪 Example `.env`

```env
PORT=3000

# PostgreSQL
DATABASE_URL=postgres://sfp:sfppassword@localhost:5432/securefiles
DB_SSL=false

JWT_SECRET=change_this_to_a_long_random_string

# 'local', 's3', or 'gdrive'
STORAGE_TYPE=local

# AWS S3
AWS_ACCESS_KEY=your_access_key
AWS_SECRET_KEY=your_secret_key
AWS_BUCKET_NAME=your-secure-bucket
AWS_REGION=us-east-1

# Google Drive
GDRIVE_CLIENT_ID=
GDRIVE_CLIENT_SECRET=
GDRIVE_FOLDER_ID=
```

---

## 🔐 Security Notes

- Files are never stored in plaintext — encryption happens in memory before upload
- Each file gets its own unique AES key (per-file key rotation)
- The `encryptionKey` field is excluded from all list API responses
- JWT tokens are required on every endpoint
- For production: replace DB-stored keys with AWS KMS or HashiCorp Vault

---

## 🌟 Roadmap

- [ ] Google Drive storage adapter
- [ ] Client-side encryption option (zero-knowledge mode)
- [ ] File sharing links with expiry
- [ ] Web dashboard UI
- [ ] Multi-user / team support
- [ ] AWS KMS key management integration
- [ ] Rate limiting and IP whitelisting

---

## 📄 License

MIT — free to use and modify.
