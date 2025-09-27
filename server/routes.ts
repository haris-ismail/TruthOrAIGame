import type { Express } from "express";
import { createServer, type Server } from "http";
import { Server as SocketIOServer } from "socket.io";
import { 
  type ServerToClientEvents, 
  type ClientToServerEvents,
  createLobbySchema,
  joinLobbySchema,
  submitStatementSchema,
  voteSchema,
  updateHostSettingsSchema,
  hostSettingsSchema,
  type Player,
  type Lobby
} from "@shared/schema";
import { storage } from "./storage";
import { gameService } from "./game-service";
import { nanoid } from "nanoid";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // Set up Socket.IO with CORS for development
  const io = new SocketIOServer<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  // Socket.IO Connection Handling
  io.on("connection", (socket) => {
    console.log(`Player connected: ${socket.id}`);

    // Create Lobby
    socket.on("createLobby", async (data, callback) => {
      try {
        const validatedData = createLobbySchema.parse(data);
        
        const playerId = nanoid();
        const hostPlayer: Player = {
          id: playerId,
          name: validatedData.playerName,
          socketId: socket.id,
          score: 0,
          isHost: true,
          isReady: true,
          isTruthTeller: false,
          hasVoted: false,
          isConnected: true,
          lastSeen: new Date()
        };

        const lobby = await storage.createLobby({
          hostId: playerId,
          players: [hostPlayer],
          settings: validatedData.settings || hostSettingsSchema.parse({}),
          gamePhase: 'lobby',
          currentRound: 0,
          rounds: [],
          truthTellerHistory: [],
          isPrivate: validatedData.isPrivate
        });

        socket.join(lobby.id);
        
        callback({ success: true, lobby });
        console.log(`Created lobby ${lobby.id} for ${validatedData.playerName}`);

      } catch (error) {
        console.error("Create lobby error:", error);
        callback({ success: false, error: "Failed to create lobby" });
      }
    });

    // Join Lobby
    socket.on("joinLobby", async (data, callback) => {
      try {
        const validatedData = joinLobbySchema.parse(data);
        const lobby = await storage.getLobby(validatedData.lobbyId);

        if (!lobby) {
          callback({ success: false, error: "Lobby not found" });
          return;
        }

        if (lobby.players.length >= lobby.settings.maxPlayers) {
          callback({ success: false, error: "Lobby is full" });
          return;
        }

        const playerId = nanoid();
        const player: Player = {
          id: playerId,
          name: validatedData.playerName,
          socketId: socket.id,
          score: 0,
          isHost: false,
          isReady: false,
          isTruthTeller: false,
          hasVoted: false,
          isConnected: true,
          lastSeen: new Date()
        };

        const success = await storage.addPlayerToLobby(lobby.id, player);
        
        if (!success) {
          callback({ success: false, error: "Failed to join lobby" });
          return;
        }

        // Handle mid-round joins
        if (lobby.gamePhase === 'active') {
          await gameService.handleMidRoundJoin(lobby.id, playerId);
        }

        socket.join(lobby.id);
        
        const updatedLobby = await storage.getLobby(lobby.id);
        callback({ success: true, lobby: updatedLobby, player });
        
        // Notify other players
        socket.to(lobby.id).emit("playerJoined", player);
        
        console.log(`${validatedData.playerName} joined lobby ${lobby.id}`);

      } catch (error) {
        console.error("Join lobby error:", error);
        callback({ success: false, error: "Failed to join lobby" });
      }
    });

    // Toggle Ready State
    socket.on("toggleReady", async (lobbyId, playerId) => {
      try {
        console.log(`Toggle ready received: lobbyId=${lobbyId}, playerId=${playerId}`);
        const player = await storage.getPlayer(lobbyId, playerId);
        if (!player) {
          console.log(`Player not found: ${playerId} in lobby ${lobbyId}`);
          return;
        }

        const newReadyState = !player.isReady;
        console.log(`Updating player ${player.name} ready state from ${player.isReady} to ${newReadyState}`);
        await storage.updatePlayer(lobbyId, playerId, { isReady: newReadyState });

        io.to(lobbyId).emit("playerReady", playerId, newReadyState);
        console.log(`Emitted playerReady event to lobby ${lobbyId}: ${playerId} = ${newReadyState}`);
        
        const updatedLobby = await storage.getLobby(lobbyId);
        if (updatedLobby) {
          io.to(lobbyId).emit("lobbyUpdated", updatedLobby);
          console.log(`Emitted lobbyUpdated to ${lobbyId} with ${updatedLobby.players.length} players`);
        }

      } catch (error) {
        console.error("Toggle ready error:", error);
      }
    });

    // Start Game
    socket.on("startGame", async (lobbyId, hostId) => {
      try {
        const lobby = await storage.getLobby(lobbyId);
        if (!lobby || lobby.hostId !== hostId) return;

        const readyPlayers = lobby.players.filter(p => p.isReady);
        if (readyPlayers.length < 3) {
          socket.emit("error", "Need at least 3 ready players to start");
          return;
        }

        const round = await gameService.startRound(lobbyId);
        if (!round) {
          socket.emit("error", "Failed to start round");
          return;
        }

        const updatedLobby = await storage.getLobby(lobbyId);
        if (updatedLobby) {
          io.to(lobbyId).emit("gameStarted", updatedLobby);
          io.to(lobbyId).emit("roundStarted", round);
        }

        console.log(`Game started in lobby ${lobbyId}`);

      } catch (error) {
        console.error("Start game error:", error);
        socket.emit("error", "Failed to start game");
      }
    });

    // Submit Truth Statement
    socket.on("submitStatement", async (data) => {
      try {
        const validatedData = submitStatementSchema.parse(data);
        
        const success = await gameService.submitTruthStatement(
          validatedData.lobbyId,
          validatedData.playerId,
          validatedData.statement
        );

        if (!success) {
          socket.emit("error", "Failed to submit statement");
          return;
        }

        const currentRound = await storage.getCurrentRound(validatedData.lobbyId);
        if (currentRound?.truthStatement && currentRound?.aiStatement) {
          io.to(validatedData.lobbyId).emit("statementsReady", 
            currentRound.truthStatement, 
            currentRound.aiStatement
          );
        }

        console.log(`Statement submitted in lobby ${validatedData.lobbyId}`);

      } catch (error) {
        console.error("Submit statement error:", error);
        socket.emit("error", "Failed to submit statement");
      }
    });

    // Vote
    socket.on("vote", async (data) => {
      try {
        const validatedData = voteSchema.parse(data);
        
        const success = await gameService.submitVote(
          validatedData.lobbyId,
          validatedData.playerId,
          validatedData.statementId
        );

        if (!success) {
          socket.emit("error", "Failed to submit vote");
          return;
        }

        io.to(validatedData.lobbyId).emit("playerVoted", validatedData.playerId);

        // Check if round is complete (results will be emitted by game service if ready)
        const currentRound = await storage.getCurrentRound(validatedData.lobbyId);
        if (currentRound?.phase === 'results') {
          const lobby = await storage.getLobby(validatedData.lobbyId);
          const truthTeller = lobby?.players.find(p => p.id === currentRound.truthTellerId);
          
          if (currentRound.results.length > 0 && truthTeller) {
            io.to(validatedData.lobbyId).emit("roundResults", currentRound.results, truthTeller);

            // Check if game should end
            const gameEnded = await gameService.checkGameEnd(validatedData.lobbyId);
            if (gameEnded && lobby) {
              const finalScores = [...lobby.players].sort((a, b) => b.score - a.score);
              io.to(validatedData.lobbyId).emit("gameEnded", finalScores);
            }
          }
        }

      } catch (error) {
        console.error("Vote error:", error);
        socket.emit("error", "Failed to submit vote");
      }
    });

    // Start Next Round
    socket.on("startNextRound", async (lobbyId, hostId) => {
      try {
        const lobby = await storage.getLobby(lobbyId);
        if (!lobby || lobby.hostId !== hostId) {
          socket.emit("error", "Only host can start next round");
          return;
        }

        if (lobby.gamePhase !== 'active') {
          socket.emit("error", "Game must be active to start next round");
          return;
        }

        console.log(`Starting next round for lobby ${lobbyId}`);
        
        const round = await gameService.startRound(lobbyId);
        if (!round) {
          socket.emit("error", "Failed to start next round");
          return;
        }

        const updatedLobby = await storage.getLobby(lobbyId);
        if (updatedLobby) {
          io.to(lobbyId).emit("roundStarted", round);
          console.log(`Next round started: Round ${round.number} in lobby ${lobbyId}`);
        }

      } catch (error) {
        console.error("Start next round error:", error);
        socket.emit("error", "Failed to start next round");
      }
    });

    // Update Host Settings
    socket.on("updateHostSettings", async (data) => {
      try {
        const validatedData = updateHostSettingsSchema.parse(data);
        
        const lobby = await storage.getLobby(validatedData.lobbyId);
        if (!lobby || lobby.hostId !== validatedData.hostId) {
          socket.emit("error", "Only host can update settings");
          return;
        }

        if (lobby.gamePhase !== 'lobby') {
          socket.emit("error", "Cannot update settings during active game");
          return;
        }

        await storage.updateHostSettings(validatedData.lobbyId, validatedData.settings);
        
        const updatedLobby = await storage.getLobby(validatedData.lobbyId);
        if (updatedLobby) {
          io.to(validatedData.lobbyId).emit("lobbyUpdated", updatedLobby);
        }

      } catch (error) {
        console.error("Update settings error:", error);
        socket.emit("error", "Failed to update settings");
      }
    });

    // Leave Lobby
    socket.on("leaveLobby", async (lobbyId, playerId) => {
      try {
        const success = await storage.removePlayerFromLobby(lobbyId, playerId);
        if (success) {
          socket.leave(lobbyId);
          socket.to(lobbyId).emit("playerLeft", playerId);
          
          const updatedLobby = await storage.getLobby(lobbyId);
          if (updatedLobby) {
            io.to(lobbyId).emit("lobbyUpdated", updatedLobby);
          }

          // Clean up timers if lobby is empty
          if (!updatedLobby || updatedLobby.players.length === 0) {
            gameService.clearLobbyTimers(lobbyId);
          }
        }
      } catch (error) {
        console.error("Leave lobby error:", error);
      }
    });

    // Reconnect
    socket.on("reconnect", async (lobbyId, playerId) => {
      try {
        const success = await gameService.handleReconnection(lobbyId, playerId, socket.id);
        
        if (success) {
          socket.join(lobbyId);
          
          const lobby = await storage.getLobby(lobbyId);
          const player = await storage.getPlayer(lobbyId, playerId);
          
          if (lobby && player) {
            socket.emit("reconnected", lobby, player);
            socket.to(lobbyId).emit("playerJoined", player); // Notify others of reconnection
          }
        }
      } catch (error) {
        console.error("Reconnect error:", error);
      }
    });

    // Handle Disconnection
    socket.on("disconnect", async () => {
      console.log(`Player disconnected: ${socket.id}`);
      
      try {
        const result = await gameService.handleDisconnection(socket.id);
        if (result) {
          socket.to(result.lobby.id).emit("playerLeft", result.player.id);
          
          const updatedLobby = await storage.getLobby(result.lobby.id);
          if (updatedLobby) {
            socket.to(result.lobby.id).emit("lobbyUpdated", updatedLobby);
          }
        }
      } catch (error) {
        console.error("Disconnect handling error:", error);
      }
    });
  });

  // Timer system for broadcasting time updates
  setInterval(async () => {
    const activeLobbies = await storage.getActiveLobbies();
    
    for (const lobby of activeLobbies) {
      const remainingTime = await gameService.getRemainingTime(lobby.id);
      if (remainingTime > 0) {
        io.to(lobby.id).emit("timeUpdate", remainingTime);
      }
    }
  }, 1000); // Update every second

  // API Routes for statistics and health checks
  app.get("/api/stats", async (req, res) => {
    try {
      const stats = gameService.getGameStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Failed to get stats" });
    }
  });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.get("/api/lobbies", async (req, res) => {
    try {
      const lobbies = await storage.getActiveLobbies();
      // Filter out private lobbies and sensitive data
      const publicLobbies = lobbies
        .filter(lobby => !lobby.isPrivate)
        .map(lobby => ({
          id: lobby.id,
          name: lobby.name,
          playerCount: lobby.players.length,
          maxPlayers: lobby.settings.maxPlayers,
          gamePhase: lobby.gamePhase,
          settings: {
            roundCount: lobby.settings.roundCount,
            aiDifficulty: lobby.settings.aiDifficulty
          }
        }));
        
      res.json(publicLobbies);
    } catch (error) {
      res.status(500).json({ error: "Failed to get lobbies" });
    }
  });

  return httpServer;
}
