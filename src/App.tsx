import React, { useState, useEffect } from "react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Separator } from "../components/ui/separator";
import { Label } from "../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "../components/ui/select";
import { Plus, X, Users, ListChecks, Settings } from "lucide-react";

interface Player {
  id: string;
  name: string;
  picksRemaining: number;
  bansUsed: number;
}

interface Option {
  id: string;
  name: string;
  suggestedBy?: string;
  status: "available" | "banned" | "picked";
}

interface GameSettings {
  picksPerPlayer: number;
  banRounds: number;
}

type GamePhase = "setup" | "playing" | "finished";
type ActionType = "ban" | "pick";

export default function App() {
  const [gamePhase, setGamePhase] = useState<GamePhase>("setup");
  const [players, setPlayers] = useState<Player[]>([]);
  const [options, setOptions] = useState<Option[]>([]);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [currentAction, setCurrentAction] = useState<ActionType>("ban");
  const [newPlayerName, setNewPlayerName] = useState("");
  const [newOptionName, setNewOptionName] = useState("");
  const [gameHistory, setGameHistory] = useState<string[]>([]);
  const [gameSettings, setGameSettings] = useState<GameSettings>({
    picksPerPlayer: 1,
    banRounds: 1
  });
  const [currentRound, setCurrentRound] = useState(1);
  const [totalBanRounds, setTotalBanRounds] = useState(0);

  const currentPlayer = players[currentPlayerIndex];
  const availableOptions = options.filter((opt) => opt.status === "available");
  const pickedOptions = options.filter((opt) => opt.status === "picked");
  const bannedOptions = options.filter((opt) => opt.status === "banned");

  const addPlayer = () => {
    if (newPlayerName.trim()) {
      setPlayers([
        ...players,
        {
          id: Date.now().toString(),
          name: newPlayerName.trim(),
          picksRemaining: gameSettings.picksPerPlayer,
          bansUsed: 0
        }
      ]);
      setNewPlayerName("");
    }
  };

  const removePlayer = (id: string) => {
    setPlayers(players.filter((p) => p.id !== id));
  };

  const addOption = () => {
    if (newOptionName.trim()) {
      setOptions([
        ...options,
        {
          id: Date.now().toString(),
          name: newOptionName.trim(),
          status: "available"
        }
      ]);
      setNewOptionName("");
    }
  };

  const removeOption = (id: string) => {
    setOptions(options.filter((o) => o.id !== id));
  };

  const updateGameSettings = (key: keyof GameSettings, value: number) => {
    const newSettings = { ...gameSettings, [key]: value };
    setGameSettings(newSettings);

    // Update existing players' picks remaining
    setPlayers(
      players.map((p) => ({
        ...p,
        picksRemaining: newSettings.picksPerPlayer
      }))
    );
  };

  const canStartGame = players.length >= 2 && options.length >= 3;

  const calculateGameFlow = () => {
    const totalBanActions = gameSettings.banRounds * players.length;
    const totalPickActions = gameSettings.picksPerPlayer * players.length;
    return { totalBanActions, totalPickActions };
  };

  const startGame = () => {
    if (canStartGame) {
      const { totalBanActions } = calculateGameFlow();
      setTotalBanRounds(gameSettings.banRounds);
      setGamePhase("playing");
      setGameHistory([
        `Game started with ${players.length} players and ${options.length} options`,
        `Each player will get ${gameSettings.picksPerPlayer} pick(s) after ${gameSettings.banRounds} ban round(s)`
      ]);
    }
  };

  const performAction = (optionId: string) => {
    const option = options.find((o) => o.id === optionId);
    if (!option || option.status !== "available") return;

    // Prevent action if player has no picks remaining (safety check)
    if (currentAction === "pick" && currentPlayer.picksRemaining <= 0) {
      return;
    }

    const newStatus = currentAction === "ban" ? "banned" : "picked";
    setOptions(
      options.map((o) => (o.id === optionId ? { ...o, status: newStatus } : o))
    );

    // Update player stats
    const updatedPlayers = players.map((p) => {
      if (p.id === currentPlayer.id) {
        if (currentAction === "ban") {
          return { ...p, bansUsed: p.bansUsed + 1 };
        } else {
          return { ...p, picksRemaining: p.picksRemaining - 1 };
        }
      }
      return p;
    });
    setPlayers(updatedPlayers);

    const actionText = `${currentPlayer.name} ${
      currentAction === "ban" ? "banned" : "picked"
    } "${option.name}"`;
    setGameHistory([...gameHistory, actionText]);

    // Move to next turn
    nextTurn(updatedPlayers);
  };

  const nextTurn = (updatedPlayers?: Player[]) => {
    const playersToCheck = updatedPlayers || players;

    // Determine next player and action
    let nextPlayerIndex = currentPlayerIndex;
    let nextAction = currentAction;
    let nextRound = currentRound;

    if (currentAction === "ban") {
      // In ban phase - check if we've completed this ban round
      const nextBanPlayerIndex =
        (currentPlayerIndex + 1) % playersToCheck.length;

      if (nextBanPlayerIndex === 0) {
        // Completed a full ban round
        nextRound = currentRound + 1;
        setCurrentRound(nextRound);

        if (nextRound > totalBanRounds) {
          // Switch to pick phase
          nextAction = "pick";
          // Find first player who still has picks remaining
          nextPlayerIndex = playersToCheck.findIndex(
            (p) => p.picksRemaining > 0
          );
          if (nextPlayerIndex === -1) {
            // No one has picks left, end game
            setTimeout(() => setGamePhase("finished"), 500);
            return;
          }
        } else {
          // Continue with next ban round
          nextPlayerIndex = 0;
        }
      } else {
        nextPlayerIndex = nextBanPlayerIndex;
      }
    } else {
      // In pick phase - find next player with picks remaining
      let foundPlayer = false;

      // Start searching from the next player
      for (let i = 1; i <= playersToCheck.length; i++) {
        const playerIndex = (currentPlayerIndex + i) % playersToCheck.length;
        const player = playersToCheck[playerIndex];

        if (player.picksRemaining > 0) {
          nextPlayerIndex = playerIndex;
          foundPlayer = true;
          break;
        }
      }

      if (!foundPlayer) {
        // No one has picks left, end game
        setTimeout(() => setGamePhase("finished"), 500);
        return;
      }
    }

    setCurrentPlayerIndex(nextPlayerIndex);
    setCurrentAction(nextAction);

    // Check if game should end due to lack of available options
    const remainingAvailable = availableOptions.length - 1;
    if (remainingAvailable <= 0) {
      setTimeout(() => setGamePhase("finished"), 500);
    }
  };

  const resetGame = () => {
    setGamePhase("setup");
    setOptions(options.map((o) => ({ ...o, status: "available" })));
    setPlayers(
      players.map((p) => ({
        ...p,
        picksRemaining: gameSettings.picksPerPlayer,
        bansUsed: 0
      }))
    );
    setCurrentPlayerIndex(0);
    setCurrentAction("ban");
    setCurrentRound(1);
    setGameHistory([]);
  };

  const getRemainingActions = () => {
    if (currentAction === "ban") {
      const remainingBanRounds = totalBanRounds - currentRound + 1;
      const remainingInCurrentRound =
        players.length - (currentPlayerIndex % players.length);
      const totalRemainingBans =
        (remainingBanRounds - 1) * players.length + remainingInCurrentRound;
      return Math.max(0, totalRemainingBans - 1);
    } else {
      return players.reduce((sum, p) => sum + p.picksRemaining, 0) - 1;
    }
  };

  const OptionTile = ({ option }: { option: Option }) => {
    const isClickable =
      gamePhase === "playing" &&
      option.status === "available" &&
      (currentAction === "ban" ||
        (currentAction === "pick" && currentPlayer?.picksRemaining > 0));

    return (
      <Card
        className={`p-4 cursor-pointer transition-all duration-200 hover:scale-105 ${
          option.status === "banned"
            ? "bg-destructive/10 border-destructive/50 opacity-60"
            : option.status === "picked"
            ? "bg-primary/10 border-primary ring-2 ring-primary/20"
            : isClickable
            ? "hover:bg-accent border-2 border-dashed border-accent-foreground/20"
            : "bg-card"
        }`}
        onClick={() => isClickable && performAction(option.id)}
      >
        <div className="text-center space-y-2">
          <h3 className="font-medium">{option.name}</h3>
          {option.status !== "available" && (
            <Badge
              variant={option.status === "banned" ? "destructive" : "default"}
            >
              {option.status === "banned" ? "Banned" : "Picked"}
            </Badge>
          )}
        </div>
      </Card>
    );
  };

  if (gamePhase === "setup") {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold">Pick/Ban Agreement System</h1>
            <p className="text-muted-foreground">
              Add players and options, configure game settings, then take turns
              banning and picking to reach an agreement
            </p>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Players Section */}
            <Card className="p-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  <h2 className="text-xl font-semibold">
                    Players ({players.length})
                  </h2>
                </div>

                <div className="flex gap-2">
                  <Input
                    placeholder="Player name"
                    value={newPlayerName}
                    onChange={(e) => setNewPlayerName(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && addPlayer()}
                  />
                  <Button onClick={addPlayer} size="sm">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>

                <div className="space-y-2">
                  {players.map((player) => (
                    <div
                      key={player.id}
                      className="flex items-center justify-between p-2 bg-accent rounded"
                    >
                      <span>{player.name}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removePlayer(player.id)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* Options Section */}
            <Card className="p-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <ListChecks className="w-5 h-5" />
                  <h2 className="text-xl font-semibold">
                    Options ({options.length})
                  </h2>
                </div>

                <div className="flex gap-2">
                  <Input
                    placeholder="Option name (e.g., movie, restaurant)"
                    value={newOptionName}
                    onChange={(e) => setNewOptionName(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && addOption()}
                  />
                  <Button onClick={addOption} size="sm">
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>

                <div className="space-y-2">
                  {options.map((option) => (
                    <div
                      key={option.id}
                      className="flex items-center justify-between p-2 bg-accent rounded"
                    >
                      <span>{option.name}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeOption(option.id)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </Card>

            {/* Game Settings Section */}
            <Card className="p-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  <h2 className="text-xl font-semibold">Game Settings</h2>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="picks-per-player">Picks per player</Label>
                    <Select
                      value={gameSettings.picksPerPlayer.toString()}
                      onValueChange={(value) =>
                        updateGameSettings("picksPerPlayer", parseInt(value))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 pick each</SelectItem>
                        <SelectItem value="2">2 picks each</SelectItem>
                        <SelectItem value="3">3 picks each</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="ban-rounds">Ban rounds</Label>
                    <Select
                      value={gameSettings.banRounds.toString()}
                      onValueChange={(value) =>
                        updateGameSettings("banRounds", parseInt(value))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">No bans</SelectItem>
                        <SelectItem value="1">1 round of bans</SelectItem>
                        <SelectItem value="2">2 rounds of bans</SelectItem>
                        <SelectItem value="3">3 rounds of bans</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="p-3 bg-muted rounded text-sm">
                    <p className="font-medium mb-1">Game Preview:</p>
                    <p>
                      • {gameSettings.banRounds} ban round(s):{" "}
                      {gameSettings.banRounds * players.length} total bans
                    </p>
                    <p>
                      • Pick phase: {gameSettings.picksPerPlayer} pick(s) per
                      player
                    </p>
                    <p>
                      • Total picks:{" "}
                      {gameSettings.picksPerPlayer * players.length}
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <div className="text-center">
            <Button
              onClick={startGame}
              disabled={!canStartGame}
              size="lg"
              className="w-full max-w-sm"
            >
              Start Game
            </Button>
            {!canStartGame && (
              <p className="text-sm text-muted-foreground mt-2">
                Need at least 2 players and 3 options to start
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (gamePhase === "playing") {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Current Turn Info */}
          <Card className="p-4">
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold">
                {currentPlayer?.name}'s turn to {currentAction}
              </h2>
              <div className="flex justify-center gap-4">
                <Badge
                  variant={currentAction === "ban" ? "destructive" : "default"}
                  className="text-lg px-4 py-2"
                >
                  {currentAction === "ban" ? "Ban an option" : "Pick an option"}
                </Badge>
                {currentAction === "ban" && (
                  <Badge variant="outline">
                    Ban Round {currentRound} of {totalBanRounds}
                  </Badge>
                )}
                {currentAction === "pick" && currentPlayer && (
                  <Badge variant="outline">
                    {currentPlayer.picksRemaining} pick(s) remaining
                  </Badge>
                )}
              </div>
            </div>
          </Card>

          {/* Options Grid */}
          <div className="space-y-4">
            <h3 className="text-xl font-semibold">
              Available Options ({availableOptions.length})
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {options.map((option) => (
                <OptionTile key={option.id} option={option} />
              ))}
            </div>
          </div>

          {/* Status Summary */}
          <div className="grid md:grid-cols-3 gap-4">
            <Card className="p-4">
              <h4 className="font-semibold text-green-600 mb-2">
                Picked ({pickedOptions.length})
              </h4>
              <div className="space-y-1">
                {pickedOptions.map((opt) => (
                  <div key={opt.id} className="text-sm">
                    {opt.name}
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-4">
              <h4 className="font-semibold text-red-600 mb-2">
                Banned ({bannedOptions.length})
              </h4>
              <div className="space-y-1">
                {bannedOptions.map((opt) => (
                  <div key={opt.id} className="text-sm">
                    {opt.name}
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-4">
              <h4 className="font-semibold mb-2">Players</h4>
              <div className="space-y-1">
                {players.map((player, index) => (
                  <div
                    key={player.id}
                    className={`text-sm ${
                      index === currentPlayerIndex
                        ? "font-bold text-primary"
                        : ""
                    }`}
                  >
                    <div className="flex justify-between">
                      <span>
                        {index === currentPlayerIndex ? "👉 " : ""}
                        {player.name}
                      </span>
                      <span className="text-muted-foreground">
                        {player.picksRemaining}p
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Finished phase
  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto space-y-6 text-center">
        <h1 className="text-3xl font-bold">🎉 Agreement Reached!</h1>

        <Card className="p-6">
          <h2 className="text-2xl font-semibold mb-4">Final Selections</h2>
          <div className="grid gap-4">
            {pickedOptions.length > 0 ? (
              <div>
                <h3 className="text-lg font-medium text-green-600 mb-2">
                  Chosen Options:
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {pickedOptions.map((option) => (
                    <Badge
                      key={option.id}
                      variant="default"
                      className="p-2 text-sm"
                    >
                      {option.name}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : (
              availableOptions.length > 0 && (
                <div>
                  <h3 className="text-lg font-medium text-blue-600 mb-2">
                    Remaining Options:
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                    {availableOptions.map((option) => (
                      <Badge
                        key={option.id}
                        variant="secondary"
                        className="p-2 text-sm"
                      >
                        {option.name}
                      </Badge>
                    ))}
                  </div>
                </div>
              )
            )}
          </div>
        </Card>

        {/* Player Statistics */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Player Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {players.map((player) => (
              <div key={player.id} className="p-3 bg-accent rounded">
                <div className="font-medium">{player.name}</div>
                <div className="text-sm text-muted-foreground">
                  Used {player.bansUsed} ban(s),{" "}
                  {gameSettings.picksPerPlayer - player.picksRemaining} pick(s)
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Separator />
          <h3 className="text-lg font-semibold">Game History</h3>
          <Card className="p-4 max-h-40 overflow-y-auto">
            {gameHistory.map((action, index) => (
              <div key={index} className="text-sm text-left py-1">
                {action}
              </div>
            ))}
          </Card>
        </div>

        <Button onClick={resetGame} size="lg">
          Play Again
        </Button>
      </div>
    </div>
  );
}
