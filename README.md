# Network Tracker

A network tracking system with a **React** frontend and **Node.js** API backend. View network devices, status, and traffic at a glance.

## Features

- **Dashboard** – Total devices, online/offline counts, uptime %, average latency, and a simple traffic chart
- **Devices** – Table of all devices with status, IP, type, latency, and last seen
- **API** – REST endpoints for stats, devices, and traffic (currently mock data; ready to plug in real discovery)

## Project structure

```
network tracking/
├── frontend/     # React (Vite + TypeScript)
├── backend/      # Node.js (Express) API
└── README.md
```

## Prerequisites

- **Node.js** 18+ (for both frontend and backend)
- **npm** (or yarn/pnpm)

## Run locally

### 1. Backend (API)

```bash
cd backend
npm install
npm run dev
```

API runs at **http://localhost:3001**. Use `npm start` for production.

### 2. Frontend (React)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

App runs at **http://localhost:5173**. The Vite config proxies `/api` to the backend, so the UI talks to the API automatically.

## API endpoints

| Method | Path            | Description        |
|--------|-----------------|--------------------|
| GET    | `/api/stats`    | Network summary    |
| GET    | `/api/devices`  | List all devices   |
| GET    | `/api/devices/:id` | Single device   |
| GET    | `/api/traffic`  | Traffic samples    |

## Extending the system

- **Real device discovery**: Replace mock `devices` in `backend/server.js` with SNMP, ARP scan, ping, or your existing inventory API.
- **Auth**: Add JWT or session middleware to the Express app and protect routes.
- **Live updates**: Add WebSockets or Server-Sent Events for real-time status and traffic.

## Tech stack

- **Frontend**: React 18, TypeScript, Vite, React Router
- **Backend**: Express, CORS
- **Styling**: CSS variables, Outfit + JetBrains Mono fonts
