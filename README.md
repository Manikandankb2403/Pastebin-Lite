# Pastebin Lite

## Description
A simple Pastebin-like application that allows users to create text pastes and
share them via a URL. Pastes can optionally expire based on time or view count.

## Tech Stack
- Node.js
- Express.js
- MongoDB Atlas

## Features
- Create and share text pastes
- Optional TTL (time-based expiry)
- Optional view-count limit
- JSON API + HTML view
- Safe rendering (no script execution)

## Running Locally
1. Clone the repository
2. Install dependencies:
   npm install
3. Set environment variables:
   - MONGODB_URI
4. Start the server:
   node server.js

## API Endpoints
- GET /api/healthz
- POST /api/pastes
- GET /api/pastes/:id
- GET /p/:id

## Persistence Layer
MongoDB Atlas is used to persist paste data across requests. Expiry and view
limits are enforced at request time to ensure deterministic behavior.
