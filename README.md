<div align="center">

# 🏓 Real-Time Ping Pong

**A full-stack multiplayer Pong platform with real-time WebSocket gameplay, matchmaking, tournaments, and containerized services.**

[![React](https://img.shields.io/badge/React-18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Django REST](https://img.shields.io/badge/Django_REST-092E20?style=for-the-badge&logo=django&logoColor=white)](https://www.django-rest-framework.org/)
[![WebSockets](https://img.shields.io/badge/WebSockets-Real--Time-1F2937?style=for-the-badge&logo=socketdotio&logoColor=white)](#architecture)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

[Overview](#overview) • [Features](#key-features) • [Architecture](#architecture) • [Challenges](#engineering-challenges) • [Quick Start](#quick-start)

</div>

---

## Preview

> **Tip:** Replace this block with a gameplay GIF or screenshot once uploaded to `docs/`.
>
> ```md
> ![Real-Time Ping Pong Gameplay](docs/demo.gif)
> ```

| Arena & Live Match | Tournament Bracket & Chat |
| :---: | :---: |
| *60fps Canvas gameplay with server-authoritative state* | *Live lobby, matchmaking queue, and bracket progression* |

---

## Overview

**Real-Time Ping Pong** is a modular, full-stack multiplayer web application built around low-latency real-time gameplay. Players can register, authenticate securely, join live 1v1 matchmaking queues, compete in structured multi-round tournaments, chat in real time, and challenge AI opponents—all running inside a reproducible containerized stack.

---

## Key Features

- **60fps Real-Time Multiplayer** — Synchronized over WebSockets with server-authoritative physics and collision validation.
- **Matchmaking & Tournaments** — Automated 1v1 matchmaking queue and multi-round tournament bracket progression.
- **Auth & Player Profiles** — Secure user registration, authentication, profile management, and persistent match history.
- **Live Chat & AI Opponents** — Real-time in-game/lobby chat channels plus single-player matches against AI opponents.
- **Containerized Stack** — Multi-service architecture orchestrated with Docker for clean networking and reproducible deployments.

---

## Architecture

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| **Frontend** | React & Canvas / Web UI | Responsive game arena rendering, tournament brackets, chat interface, and live lobby state. |
| **Backend & Real-Time** | Django REST & WebSockets | RESTful endpoints for auth and profiles paired with WebSocket rooms for frame sync and live messaging. |
| **Data & Presence** | PostgreSQL & Redis | Relational persistence for users, stats, and match history; low-latency state and presence tracking. |
| **Infrastructure** | Docker & Reverse Proxy | Isolated containers with clean service networking and reproducible environment configuration. |

```mermaid
flowchart LR
    Client["React + Canvas Client"] <-->|HTTPS / REST| Proxy["Reverse Proxy"]
    Client <-->|WSS / WebSockets| Proxy
    Proxy --> API["Django REST & WebSocket Server"]
    API --> PG[("PostgreSQL\nUsers & Match History")]
    API --> Redis[("Redis\nRooms & Presence")]
```

---

## Engineering Challenges

### 1. Deterministic Physics Across Varying Network Latency
- **Challenge:** Keeping paddle movement and ball trajectories consistent across clients experiencing different network latencies.
- **Solution:** Implemented server-authoritative game loop ticks over WebSockets so the backend validates collisions and broadcasts canonical state frames to both clients.

### 2. Concurrent Tournament State Coordination
- **Challenge:** Coordinating tournament states reliably when players join, disconnect, or finish matches concurrently.
- **Solution:** Modeled explicit room and bracket state transitions with clean disconnect handling and real-time status updates across active participants.

---

## Quick Start

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) & Docker Compose

### Run Locally

```bash
# 1. Clone the repository
git clone https://github.com/mrfadil10/Ping_Pong.git
cd Ping_Pong

# 2. Configure environment variables (adjust to match your .env.example)
cp .env.example .env

# 3. Build and start all services
docker compose up --build
```

> **Note:** Update step 2 & 3 above if your repository uses a custom `Makefile` target (e.g., `make up`).

---

## Author

**Mohammed Fadil** — Full-Stack Engineer

[![GitHub](https://img.shields.io/badge/GitHub-mrfadil10-181717?style=flat-square&logo=github)](https://github.com/mrfadil10)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Mohammed_Fadil-0A66C2?style=flat-square&logo=linkedin)](https://www.linkedin.com/in/mohammed-fadil-38616618b/)
[![Email](https://img.shields.io/badge/Email-mohamedfadel2077@gmail.com-EA4335?style=flat-square&logo=gmail&logoColor=white)](mailto:mohamedfadel2077@gmail.com)
