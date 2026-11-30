# DeliverMate

A voice-first multilingual delivery coordination prototype.

## Features in this prototype
- Customer and delivery-partner role switch
- Telugu, Hindi and English language selection
- Sample Telugu ↔ Hindi conversation
- Browser text-to-speech playback when supported
- Optional browser speech-recognition test when supported
- Delivery location and time coordination
- Separate customer and partner confirmation controls
- Clear prototype disclaimer: no real courier integration

## Run locally without Docker
Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Run with Docker
Requirements: Docker Desktop.

```bash
docker compose up --build
```

Open http://localhost:3000.

Stop the app with:

```bash
docker compose down
```

## Health check
Open http://localhost:3000/api/health. The server should return a JSON status.

## Important limitations
This is a hackathon prototype. The sample conversation demonstrates the intended experience but is not live machine translation. Browser speech recognition and speech playback vary by browser and device. No calls are placed, no courier is contacted, and no official delivery slot is changed. Real translation, telephony and courier integrations require suitable services, permissions and authorised APIs.

The app starts without API keys or a `.env` file. Copy `.env.example` only if you later add optional integrations.
