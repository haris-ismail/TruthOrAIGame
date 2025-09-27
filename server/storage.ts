import { 
  type Lobby, 
  type Player, 
  type Round, 
  type InsertLobby,
  type HostSettings 
} from "@shared/schema";
import { nanoid } from "nanoid";

export interface IStorage {
  // Lobby Management
  createLobby(lobby: InsertLobby): Promise<Lobby>;
  getLobby(id: string): Promise<Lobby | undefined>;
  updateLobby(id: string, updates: Partial<Lobby>): Promise<Lobby | undefined>;
  deleteLobby(id: string): Promise<boolean>;
  getAllLobbies(): Promise<Lobby[]>;
  getActiveLobbies(): Promise<Lobby[]>;
  
  // Player Management within Lobbies
  addPlayerToLobby(lobbyId: string, player: Player): Promise<boolean>;
  removePlayerFromLobby(lobbyId: string, playerId: string): Promise<boolean>;
  updatePlayer(lobbyId: string, playerId: string, updates: Partial<Player>): Promise<boolean>;
  getPlayer(lobbyId: string, playerId: string): Promise<Player | undefined>;
  
  // Game State Management
  startRound(lobbyId: string, round: Round): Promise<boolean>;
  updateRound(lobbyId: string, roundNumber: number, updates: Partial<Round>): Promise<boolean>;
  getCurrentRound(lobbyId: string): Promise<Round | undefined>;
  
  // Host Settings
  updateHostSettings(lobbyId: string, settings: HostSettings): Promise<boolean>;
  
  // Cleanup and Maintenance
  cleanupInactiveLobbies(inactiveThresholdMinutes?: number): Promise<number>;
  getLobbiesByPlayer(playerId: string): Promise<Lobby[]>;
}

export class MemStorage implements IStorage {
  private lobbies: Map<string, Lobby>;
  private lastCleanup: Date;

  constructor() {
    this.lobbies = new Map();
    this.lastCleanup = new Date();
    
    // Run cleanup every 10 minutes
    setInterval(() => {
      this.cleanupInactiveLobbies(30); // Remove lobbies inactive for 30+ minutes
    }, 10 * 60 * 1000);
  }

  // Lobby Management
  async createLobby(insertLobby: InsertLobby): Promise<Lobby> {
    const id = nanoid(6).toUpperCase();
    const lobby: Lobby = {
      ...insertLobby,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    this.lobbies.set(id, lobby);
    return lobby;
  }

  async getLobby(id: string): Promise<Lobby | undefined> {
    return this.lobbies.get(id);
  }

  async updateLobby(id: string, updates: Partial<Lobby>): Promise<Lobby | undefined> {
    const lobby = this.lobbies.get(id);
    if (!lobby) return undefined;
    
    const updatedLobby = {
      ...lobby,
      ...updates,
      updatedAt: new Date(),
    };
    
    this.lobbies.set(id, updatedLobby);
    return updatedLobby;
  }

  async deleteLobby(id: string): Promise<boolean> {
    return this.lobbies.delete(id);
  }

  async getAllLobbies(): Promise<Lobby[]> {
    return Array.from(this.lobbies.values());
  }

  async getActiveLobbies(): Promise<Lobby[]> {
    return Array.from(this.lobbies.values()).filter(
      lobby => lobby.gamePhase !== 'finished'
    );
  }

  // Player Management
  async addPlayerToLobby(lobbyId: string, player: Player): Promise<boolean> {
    const lobby = this.lobbies.get(lobbyId);
    if (!lobby) return false;
    
    // Check if player already exists by ID
    const existingPlayerIndex = lobby.players.findIndex(p => p.id === player.id);
    if (existingPlayerIndex >= 0) {
      // Update existing player (reconnection case)
      lobby.players[existingPlayerIndex] = { 
        ...lobby.players[existingPlayerIndex], 
        ...player, 
        isConnected: true,
        lastSeen: new Date() 
      };
    } else {
      // Check for duplicate player name and remove old entry (different socket ID case)
      const duplicateNameIndex = lobby.players.findIndex(p => p.name === player.name);
      if (duplicateNameIndex >= 0) {
        console.log(`Removing duplicate player name ${player.name} from lobby ${lobbyId}`);
        lobby.players.splice(duplicateNameIndex, 1);
      }
      
      // Add new player
      if (lobby.players.length >= lobby.settings.maxPlayers) return false;
      lobby.players.push(player);
    }
    
    lobby.updatedAt = new Date();
    return true;
  }

  async removePlayerFromLobby(lobbyId: string, playerId: string): Promise<boolean> {
    const lobby = this.lobbies.get(lobbyId);
    if (!lobby) return false;
    
    const playerIndex = lobby.players.findIndex(p => p.id === playerId);
    if (playerIndex === -1) return false;
    
    const player = lobby.players[playerIndex];
    
    // If it's the host and there are other players, transfer host to next player
    if (player.isHost && lobby.players.length > 1) {
      const nextHost = lobby.players.find(p => p.id !== playerId);
      if (nextHost) {
        nextHost.isHost = true;
      }
    }
    
    lobby.players.splice(playerIndex, 1);
    lobby.updatedAt = new Date();
    
    // Delete lobby if no players remain
    if (lobby.players.length === 0) {
      this.lobbies.delete(lobbyId);
    }
    
    return true;
  }

  async updatePlayer(lobbyId: string, playerId: string, updates: Partial<Player>): Promise<boolean> {
    const lobby = this.lobbies.get(lobbyId);
    if (!lobby) return false;
    
    const playerIndex = lobby.players.findIndex(p => p.id === playerId);
    if (playerIndex === -1) return false;
    
    lobby.players[playerIndex] = {
      ...lobby.players[playerIndex],
      ...updates,
      lastSeen: new Date()
    };
    
    lobby.updatedAt = new Date();
    return true;
  }

  async getPlayer(lobbyId: string, playerId: string): Promise<Player | undefined> {
    const lobby = this.lobbies.get(lobbyId);
    if (!lobby) return undefined;
    
    return lobby.players.find(p => p.id === playerId);
  }

  // Game State Management
  async startRound(lobbyId: string, round: Round): Promise<boolean> {
    const lobby = this.lobbies.get(lobbyId);
    if (!lobby) return false;
    
    lobby.rounds.push(round);
    lobby.currentRound = round.number;
    lobby.gamePhase = 'active';
    lobby.updatedAt = new Date();
    
    return true;
  }

  async updateRound(lobbyId: string, roundNumber: number, updates: Partial<Round>): Promise<boolean> {
    const lobby = this.lobbies.get(lobbyId);
    if (!lobby) return false;
    
    const roundIndex = lobby.rounds.findIndex(r => r.number === roundNumber);
    if (roundIndex === -1) return false;
    
    lobby.rounds[roundIndex] = {
      ...lobby.rounds[roundIndex],
      ...updates,
    };
    
    lobby.updatedAt = new Date();
    return true;
  }

  async getCurrentRound(lobbyId: string): Promise<Round | undefined> {
    const lobby = this.lobbies.get(lobbyId);
    if (!lobby) return undefined;
    
    return lobby.rounds.find(r => r.number === lobby.currentRound);
  }

  async updateHostSettings(lobbyId: string, settings: HostSettings): Promise<boolean> {
    const lobby = this.lobbies.get(lobbyId);
    if (!lobby) return false;
    
    lobby.settings = settings;
    lobby.updatedAt = new Date();
    
    return true;
  }

  // Utility Methods
  async cleanupInactiveLobbies(inactiveThresholdMinutes: number = 30): Promise<number> {
    const cutoffTime = new Date(Date.now() - inactiveThresholdMinutes * 60 * 1000);
    let cleanedUp = 0;
    
    const lobbyEntries = Array.from(this.lobbies.entries());
    for (const [id, lobby] of lobbyEntries) {
      // Mark disconnected players
      let hasActivePlayers = false;
      
      for (const player of lobby.players) {
        if (player.lastSeen > cutoffTime) {
          hasActivePlayers = true;
        } else {
          player.isConnected = false;
        }
      }
      
      // Remove lobbies with no active players or very old lobbies
      if (!hasActivePlayers || lobby.updatedAt < cutoffTime) {
        this.lobbies.delete(id);
        cleanedUp++;
      }
    }
    
    this.lastCleanup = new Date();
    console.log(`Cleaned up ${cleanedUp} inactive lobbies`);
    
    return cleanedUp;
  }

  async getLobbiesByPlayer(playerId: string): Promise<Lobby[]> {
    return Array.from(this.lobbies.values()).filter(lobby =>
      lobby.players.some(p => p.id === playerId)
    );
  }

  // Redis-like additional methods for advanced features
  async setPlayerReconnectData(lobbyId: string, playerId: string, socketId: string): Promise<boolean> {
    return this.updatePlayer(lobbyId, playerId, { 
      socketId, 
      isConnected: true, 
      lastSeen: new Date() 
    });
  }

  async getPlayerBySocketId(socketId: string): Promise<{ lobby: Lobby, player: Player } | undefined> {
    const lobbies = Array.from(this.lobbies.values());
    for (const lobby of lobbies) {
      const player = lobby.players.find((p: Player) => p.socketId === socketId);
      if (player) {
        return { lobby, player };
      }
    }
    return undefined;
  }

  // Get statistics for monitoring
  getStats() {
    const lobbies = Array.from(this.lobbies.values());
    return {
      totalLobbies: lobbies.length,
      activeLobbies: lobbies.filter(l => l.gamePhase === 'active').length,
      lobbyPhase: lobbies.filter(l => l.gamePhase === 'lobby').length,
      totalPlayers: lobbies.reduce((sum, l) => sum + l.players.length, 0),
      connectedPlayers: lobbies.reduce((sum, l) => sum + l.players.filter(p => p.isConnected).length, 0),
    };
  }
}

export const storage = new MemStorage();
