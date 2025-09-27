import { io, Socket } from 'socket.io-client';
import type { 
  ServerToClientEvents, 
  ClientToServerEvents,
  Lobby,
  Player,
  Statement,
  VoteResult,
  Round
} from '@shared/schema';

class SocketService {
  private socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;
  private listeners: Map<string, Function[]> = new Map();
  private readyToggleTimeout: NodeJS.Timeout | null = null;

  connect() {
    if (this.socket?.connected) return this.socket;

    // Clean up previous socket if it exists
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
    }

    this.socket = io(window.location.origin, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    console.log('Registering Socket.IO event listeners...');
    
    // Set up event forwarding with debugging
    this.socket.on('playerJoined', (player) => {
      console.log('Socket received playerJoined:', player.name);
      this.emit('playerJoined', player);
    });
    this.socket.on('playerLeft', (playerId) => {
      console.log('Socket received playerLeft:', playerId);
      this.emit('playerLeft', playerId);
    });
    this.socket.on('playerReady', (playerId, isReady) => {
      console.log('Socket received playerReady:', playerId, '=', isReady);
      this.emit('playerReady', playerId, isReady);
    });
    this.socket.on('gameStarted', (lobby) => {
      console.log('Socket received gameStarted for lobby:', lobby.id);
      this.emit('gameStarted', lobby);
    });
    this.socket.on('roundStarted', (round) => {
      console.log('Socket received roundStarted event:', round);
      this.emit('roundStarted', round);
    });
    this.socket.on('statementsReady', (truth, ai) => this.emit('statementsReady', truth, ai));
    this.socket.on('playerVoted', (playerId) => this.emit('playerVoted', playerId));
    this.socket.on('roundResults', (results, truthTeller) => this.emit('roundResults', results, truthTeller));
    this.socket.on('gameEnded', (finalScores) => this.emit('gameEnded', finalScores));
    this.socket.on('lobbyUpdated', (lobby) => {
      console.log('Socket received lobbyUpdated:', lobby.id, 'with', lobby.players.length, 'players');
      this.emit('lobbyUpdated', lobby);
    });
    this.socket.on('error', (message) => this.emit('error', message));
    this.socket.on('reconnected', (lobby, player) => {
      console.log('Socket received reconnected:', lobby.id, player.name);
      this.emit('reconnected', lobby, player);
    });
    this.socket.on('timeUpdate', (remainingTime) => this.emit('timeUpdate', remainingTime));

    // Connection events
    this.socket.on('connect', () => {
      console.log('Connected to server');
      this.emit('connected');
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
      this.emit('disconnected');
    });

    console.log('Socket.IO event listeners registered.');
    return this.socket;
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.listeners.clear();
  }

  // Event emitter methods
  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  off(event: string, callback?: Function) {
    if (!this.listeners.has(event)) return;
    
    if (callback) {
      const callbacks = this.listeners.get(event)!;
      const index = callbacks.indexOf(callback);
      if (index > -1) callbacks.splice(index, 1);
    } else {
      this.listeners.delete(event);
    }
  }

  emit(event: string, ...args: any[]) {
    const callbacks = this.listeners.get(event) || [];
    callbacks.forEach(callback => callback(...args));
  }

  // Game methods
  createLobby(playerName: string, settings?: any, isPrivate: boolean = false): Promise<{ success: boolean; lobby?: Lobby; error?: string }> {
    return new Promise((resolve) => {
      if (!this.socket) {
        resolve({ success: false, error: 'Not connected to server' });
        return;
      }
      
      this.socket.emit('createLobby', { playerName, settings, isPrivate }, resolve);
    });
  }

  joinLobby(playerName: string, lobbyId: string): Promise<{ success: boolean; lobby?: Lobby; player?: Player; error?: string }> {
    return new Promise((resolve) => {
      if (!this.socket) {
        resolve({ success: false, error: 'Not connected to server' });
        return;
      }
      
      this.socket.emit('joinLobby', { playerName, lobbyId }, resolve);
    });
  }

  toggleReady(lobbyId: string, playerId: string) {
    // Throttle ready toggle to prevent rapid clicks
    if (this.readyToggleTimeout) {
      clearTimeout(this.readyToggleTimeout);
    }
    
    this.readyToggleTimeout = setTimeout(() => {
      console.log('Toggling ready state:', lobbyId, playerId);
      this.socket?.emit('toggleReady', lobbyId, playerId);
      this.readyToggleTimeout = null;
    }, 300); // 300ms throttle
  }

  startGame(lobbyId: string, hostId: string) {
    this.socket?.emit('startGame', lobbyId, hostId);
  }

  startNextRound(lobbyId: string, hostId: string) {
    this.socket?.emit('startNextRound', lobbyId, hostId);
  }

  submitStatement(lobbyId: string, playerId: string, statement: string) {
    this.socket?.emit('submitStatement', { lobbyId, playerId, statement });
  }

  vote(lobbyId: string, playerId: string, statementId: string) {
    this.socket?.emit('vote', { lobbyId, playerId, statementId });
  }

  updateHostSettings(lobbyId: string, hostId: string, settings: any) {
    this.socket?.emit('updateHostSettings', { lobbyId, hostId, settings });
  }

  leaveLobby(lobbyId: string, playerId: string) {
    this.socket?.emit('leaveLobby', lobbyId, playerId);
  }

  reconnectToLobby(lobbyId: string, playerId: string) {
    console.log('Emitting reconnect event:', lobbyId, playerId);
    if (this.socket?.connected) {
      this.socket.emit('reconnect', lobbyId, playerId);
      console.log('Reconnect event emitted successfully');
    } else {
      console.log('Socket not connected, cannot emit reconnect');
    }
  }

  isConnected() {
    return this.socket?.connected || false;
  }
}

export const socketService = new SocketService();
export default socketService;