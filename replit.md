# Truth or AI - Multiplayer Deception Game

## Overview

Truth or AI is a real-time multiplayer party game where players test their ability to distinguish between genuine human statements and AI-generated fakes. Players take turns as "Truth Tellers" who submit real personal anecdotes, while an AI system generates believable fake statements. Other players vote on which statement they believe is genuine, earning points for correct guesses. The game features lobby-based sessions, real-time Socket.IO communication, and a modern gaming-inspired dark theme interface.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The client uses React with TypeScript in a single-page application structure. The UI is built with Radix UI components and styled using Tailwind CSS with a custom dark gaming theme. The application follows a component-based architecture with clear separation between game phases (lobby, truth-telling, voting, results). State management is handled through React hooks and context, with TanStack Query for server state management. Socket.IO client handles real-time communication for multiplayer functionality.

### Backend Architecture  
The server is built with Express.js and Socket.IO for real-time multiplayer communication. The architecture follows a service-oriented pattern with separate modules for game logic, AI integration, and data storage. Game state is managed in-memory with automatic cleanup of inactive lobbies. The server handles lobby creation/management, game flow orchestration, player authentication via socket connections, and real-time event broadcasting to all connected clients.

### Database and Storage
The application uses an in-memory storage solution for game state with automatic cleanup mechanisms. Database schema is defined using Drizzle ORM with PostgreSQL support configured but currently using memory storage for development. The storage layer abstracts data operations through interfaces, allowing easy transition to persistent database storage when needed.

### Real-time Communication
Socket.IO manages bidirectional communication between clients and server. Events cover the complete game lifecycle including player connections, lobby management, game state updates, voting, and results. The system handles connection management, reconnection logic, and ensures all players stay synchronized throughout the game experience.

### AI Integration
OpenAI GPT-5 integration generates believable fake statements that match the style and tone of real user submissions. The AI service includes prompt engineering for different difficulty levels, believability scoring, and style matching. The system ensures generated content maintains appropriate length and tone while being challenging for players to identify as AI-generated.

## External Dependencies

- **OpenAI API**: GPT-5 model for generating fake statements with believability scoring
- **Socket.IO**: Real-time bidirectional communication for multiplayer functionality  
- **Neon Database**: PostgreSQL hosting service (configured for future use)
- **Radix UI**: Accessible component primitives for building the user interface
- **TanStack Query**: Server state management and caching for React
- **Tailwind CSS**: Utility-first CSS framework for styling
- **Vite**: Build tool and development server for fast frontend development
- **Drizzle ORM**: Type-safe database toolkit for PostgreSQL integration