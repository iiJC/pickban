import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from "react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Badge } from "../components/ui/badge";
import { Separator } from "../components/ui/separator";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Plus, X, Users, ListChecks, Settings } from "lucide-react";
export default function App() {
    const [gamePhase, setGamePhase] = useState("setup");
    const [players, setPlayers] = useState([]);
    const [options, setOptions] = useState([]);
    const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
    const [currentAction, setCurrentAction] = useState("ban");
    const [newPlayerName, setNewPlayerName] = useState("");
    const [newOptionName, setNewOptionName] = useState("");
    const [gameHistory, setGameHistory] = useState([]);
    const [gameSettings, setGameSettings] = useState({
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
    const removePlayer = (id) => {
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
    const removeOption = (id) => {
        setOptions(options.filter((o) => o.id !== id));
    };
    const updateGameSettings = (key, value) => {
        const newSettings = { ...gameSettings, [key]: value };
        setGameSettings(newSettings);
        // Update existing players' picks remaining
        setPlayers(players.map((p) => ({
            ...p,
            picksRemaining: newSettings.picksPerPlayer
        })));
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
    const performAction = (optionId) => {
        const option = options.find((o) => o.id === optionId);
        if (!option || option.status !== "available")
            return;
        // Prevent action if player has no picks remaining (safety check)
        if (currentAction === "pick" && currentPlayer.picksRemaining <= 0) {
            return;
        }
        const newStatus = currentAction === "ban" ? "banned" : "picked";
        setOptions(options.map((o) => (o.id === optionId ? { ...o, status: newStatus } : o)));
        // Update player stats
        const updatedPlayers = players.map((p) => {
            if (p.id === currentPlayer.id) {
                if (currentAction === "ban") {
                    return { ...p, bansUsed: p.bansUsed + 1 };
                }
                else {
                    return { ...p, picksRemaining: p.picksRemaining - 1 };
                }
            }
            return p;
        });
        setPlayers(updatedPlayers);
        const actionText = `${currentPlayer.name} ${currentAction === "ban" ? "banned" : "picked"} "${option.name}"`;
        setGameHistory([...gameHistory, actionText]);
        // Move to next turn
        nextTurn(updatedPlayers);
    };
    const nextTurn = (updatedPlayers) => {
        const playersToCheck = updatedPlayers || players;
        // Determine next player and action
        let nextPlayerIndex = currentPlayerIndex;
        let nextAction = currentAction;
        let nextRound = currentRound;
        if (currentAction === "ban") {
            // In ban phase - check if we've completed this ban round
            const nextBanPlayerIndex = (currentPlayerIndex + 1) % playersToCheck.length;
            if (nextBanPlayerIndex === 0) {
                // Completed a full ban round
                nextRound = currentRound + 1;
                setCurrentRound(nextRound);
                if (nextRound > totalBanRounds) {
                    // Switch to pick phase
                    nextAction = "pick";
                    // Find first player who still has picks remaining
                    nextPlayerIndex = playersToCheck.findIndex((p) => p.picksRemaining > 0);
                    if (nextPlayerIndex === -1) {
                        // No one has picks left, end game
                        setTimeout(() => setGamePhase("finished"), 500);
                        return;
                    }
                }
                else {
                    // Continue with next ban round
                    nextPlayerIndex = 0;
                }
            }
            else {
                nextPlayerIndex = nextBanPlayerIndex;
            }
        }
        else {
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
        setPlayers(players.map((p) => ({
            ...p,
            picksRemaining: gameSettings.picksPerPlayer,
            bansUsed: 0
        })));
        setCurrentPlayerIndex(0);
        setCurrentAction("ban");
        setCurrentRound(1);
        setGameHistory([]);
    };
    const getRemainingActions = () => {
        if (currentAction === "ban") {
            const remainingBanRounds = totalBanRounds - currentRound + 1;
            const remainingInCurrentRound = players.length - (currentPlayerIndex % players.length);
            const totalRemainingBans = (remainingBanRounds - 1) * players.length + remainingInCurrentRound;
            return Math.max(0, totalRemainingBans - 1);
        }
        else {
            return players.reduce((sum, p) => sum + p.picksRemaining, 0) - 1;
        }
    };
    const OptionTile = ({ option }) => {
        const isClickable = gamePhase === "playing" &&
            option.status === "available" &&
            (currentAction === "ban" ||
                (currentAction === "pick" && currentPlayer?.picksRemaining > 0));
        return (_jsx(Card, { className: `p-4 cursor-pointer transition-all duration-200 hover:scale-105 ${option.status === "banned"
                ? "bg-destructive/10 border-destructive/50 opacity-60"
                : option.status === "picked"
                    ? "bg-primary/10 border-primary ring-2 ring-primary/20"
                    : isClickable
                        ? "hover:bg-accent border-2 border-dashed border-accent-foreground/20"
                        : "bg-card"}`, onClick: () => isClickable && performAction(option.id), children: _jsxs("div", { className: "text-center space-y-2", children: [_jsx("h3", { className: "font-medium", children: option.name }), option.status !== "available" && (_jsx(Badge, { variant: option.status === "banned" ? "destructive" : "default", children: option.status === "banned" ? "Banned" : "Picked" }))] }) }));
    };
    if (gamePhase === "setup") {
        return (_jsx("div", { className: "min-h-screen bg-background p-4", children: _jsxs("div", { className: "max-w-5xl mx-auto space-y-6", children: [_jsxs("div", { className: "text-center space-y-2", children: [_jsx("h1", { className: "text-3xl font-bold", children: "Pick/Ban Agreement System" }), _jsx("p", { className: "text-muted-foreground", children: "Add players and options, configure game settings, then take turns banning and picking to reach an agreement" })] }), _jsxs("div", { className: "grid lg:grid-cols-3 gap-6", children: [_jsx(Card, { className: "p-6", children: _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Users, { className: "w-5 h-5" }), _jsxs("h2", { className: "text-xl font-semibold", children: ["Players (", players.length, ")"] })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx(Input, { placeholder: "Player name", value: newPlayerName, onChange: (e) => setNewPlayerName(e.target.value), onKeyPress: (e) => e.key === "Enter" && addPlayer() }), _jsx(Button, { onClick: addPlayer, size: "sm", children: _jsx(Plus, { className: "w-4 h-4" }) })] }), _jsx("div", { className: "space-y-2", children: players.map((player) => (_jsxs("div", { className: "flex items-center justify-between p-2 bg-accent rounded", children: [_jsx("span", { children: player.name }), _jsx(Button, { variant: "ghost", size: "sm", onClick: () => removePlayer(player.id), children: _jsx(X, { className: "w-4 h-4" }) })] }, player.id))) })] }) }), _jsx(Card, { className: "p-6", children: _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(ListChecks, { className: "w-5 h-5" }), _jsxs("h2", { className: "text-xl font-semibold", children: ["Options (", options.length, ")"] })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx(Input, { placeholder: "Option name (e.g., movie, restaurant)", value: newOptionName, onChange: (e) => setNewOptionName(e.target.value), onKeyPress: (e) => e.key === "Enter" && addOption() }), _jsx(Button, { onClick: addOption, size: "sm", children: _jsx(Plus, { className: "w-4 h-4" }) })] }), _jsx("div", { className: "space-y-2", children: options.map((option) => (_jsxs("div", { className: "flex items-center justify-between p-2 bg-accent rounded", children: [_jsx("span", { children: option.name }), _jsx(Button, { variant: "ghost", size: "sm", onClick: () => removeOption(option.id), children: _jsx(X, { className: "w-4 h-4" }) })] }, option.id))) })] }) }), _jsx(Card, { className: "p-6", children: _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Settings, { className: "w-5 h-5" }), _jsx("h2", { className: "text-xl font-semibold", children: "Game Settings" })] }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "picks-per-player", children: "Picks per player" }), _jsxs(Select, { value: gameSettings.picksPerPlayer.toString(), onValueChange: (value) => updateGameSettings("picksPerPlayer", parseInt(value)), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: "1", children: "1 pick each" }), _jsx(SelectItem, { value: "2", children: "2 picks each" }), _jsx(SelectItem, { value: "3", children: "3 picks each" })] })] })] }), _jsxs("div", { className: "space-y-2", children: [_jsx(Label, { htmlFor: "ban-rounds", children: "Ban rounds" }), _jsxs(Select, { value: gameSettings.banRounds.toString(), onValueChange: (value) => updateGameSettings("banRounds", parseInt(value)), children: [_jsx(SelectTrigger, { children: _jsx(SelectValue, {}) }), _jsxs(SelectContent, { children: [_jsx(SelectItem, { value: "0", children: "No bans" }), _jsx(SelectItem, { value: "1", children: "1 round of bans" }), _jsx(SelectItem, { value: "2", children: "2 rounds of bans" }), _jsx(SelectItem, { value: "3", children: "3 rounds of bans" })] })] })] }), _jsxs("div", { className: "p-3 bg-muted rounded text-sm", children: [_jsx("p", { className: "font-medium mb-1", children: "Game Preview:" }), _jsxs("p", { children: ["\u2022 ", gameSettings.banRounds, " ban round(s):", " ", gameSettings.banRounds * players.length, " total bans"] }), _jsxs("p", { children: ["\u2022 Pick phase: ", gameSettings.picksPerPlayer, " pick(s) per player"] }), _jsxs("p", { children: ["\u2022 Total picks:", " ", gameSettings.picksPerPlayer * players.length] })] })] })] }) })] }), _jsxs("div", { className: "text-center", children: [_jsx(Button, { onClick: startGame, disabled: !canStartGame, size: "lg", className: "w-full max-w-sm", children: "Start Game" }), !canStartGame && (_jsx("p", { className: "text-sm text-muted-foreground mt-2", children: "Need at least 2 players and 3 options to start" }))] })] }) }));
    }
    if (gamePhase === "playing") {
        return (_jsx("div", { className: "min-h-screen bg-background p-4", children: _jsxs("div", { className: "max-w-6xl mx-auto space-y-6", children: [_jsx(Card, { className: "p-4", children: _jsxs("div", { className: "text-center space-y-2", children: [_jsxs("h2", { className: "text-2xl font-bold", children: [currentPlayer?.name, "'s turn to ", currentAction] }), _jsxs("div", { className: "flex justify-center gap-4", children: [_jsx(Badge, { variant: currentAction === "ban" ? "destructive" : "default", className: "text-lg px-4 py-2", children: currentAction === "ban" ? "Ban an option" : "Pick an option" }), currentAction === "ban" && (_jsxs(Badge, { variant: "outline", children: ["Ban Round ", currentRound, " of ", totalBanRounds] })), currentAction === "pick" && currentPlayer && (_jsxs(Badge, { variant: "outline", children: [currentPlayer.picksRemaining, " pick(s) remaining"] }))] })] }) }), _jsxs("div", { className: "space-y-4", children: [_jsxs("h3", { className: "text-xl font-semibold", children: ["Available Options (", availableOptions.length, ")"] }), _jsx("div", { className: "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4", children: options.map((option) => (_jsx(OptionTile, { option: option }, option.id))) })] }), _jsxs("div", { className: "grid md:grid-cols-3 gap-4", children: [_jsxs(Card, { className: "p-4", children: [_jsxs("h4", { className: "font-semibold text-green-600 mb-2", children: ["Picked (", pickedOptions.length, ")"] }), _jsx("div", { className: "space-y-1", children: pickedOptions.map((opt) => (_jsx("div", { className: "text-sm", children: opt.name }, opt.id))) })] }), _jsxs(Card, { className: "p-4", children: [_jsxs("h4", { className: "font-semibold text-red-600 mb-2", children: ["Banned (", bannedOptions.length, ")"] }), _jsx("div", { className: "space-y-1", children: bannedOptions.map((opt) => (_jsx("div", { className: "text-sm", children: opt.name }, opt.id))) })] }), _jsxs(Card, { className: "p-4", children: [_jsx("h4", { className: "font-semibold mb-2", children: "Players" }), _jsx("div", { className: "space-y-1", children: players.map((player, index) => (_jsx("div", { className: `text-sm ${index === currentPlayerIndex
                                                ? "font-bold text-primary"
                                                : ""}`, children: _jsxs("div", { className: "flex justify-between", children: [_jsxs("span", { children: [index === currentPlayerIndex ? "👉 " : "", player.name] }), _jsxs("span", { className: "text-muted-foreground", children: [player.picksRemaining, "p"] })] }) }, player.id))) })] })] })] }) }));
    }
    // Finished phase
    return (_jsx("div", { className: "min-h-screen bg-background p-4", children: _jsxs("div", { className: "max-w-4xl mx-auto space-y-6 text-center", children: [_jsx("h1", { className: "text-3xl font-bold", children: "\uD83C\uDF89 Agreement Reached!" }), _jsxs(Card, { className: "p-6", children: [_jsx("h2", { className: "text-2xl font-semibold mb-4", children: "Final Selections" }), _jsx("div", { className: "grid gap-4", children: pickedOptions.length > 0 ? (_jsxs("div", { children: [_jsx("h3", { className: "text-lg font-medium text-green-600 mb-2", children: "Chosen Options:" }), _jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2", children: pickedOptions.map((option) => (_jsx(Badge, { variant: "default", className: "p-2 text-sm", children: option.name }, option.id))) })] })) : (availableOptions.length > 0 && (_jsxs("div", { children: [_jsx("h3", { className: "text-lg font-medium text-blue-600 mb-2", children: "Remaining Options:" }), _jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2", children: availableOptions.map((option) => (_jsx(Badge, { variant: "secondary", className: "p-2 text-sm", children: option.name }, option.id))) })] }))) })] }), _jsxs(Card, { className: "p-6", children: [_jsx("h3", { className: "text-lg font-semibold mb-4", children: "Player Summary" }), _jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4", children: players.map((player) => (_jsxs("div", { className: "p-3 bg-accent rounded", children: [_jsx("div", { className: "font-medium", children: player.name }), _jsxs("div", { className: "text-sm text-muted-foreground", children: ["Used ", player.bansUsed, " ban(s),", " ", gameSettings.picksPerPlayer - player.picksRemaining, " pick(s)"] })] }, player.id))) })] }), _jsxs("div", { className: "space-y-4", children: [_jsx(Separator, {}), _jsx("h3", { className: "text-lg font-semibold", children: "Game History" }), _jsx(Card, { className: "p-4 max-h-40 overflow-y-auto", children: gameHistory.map((action, index) => (_jsx("div", { className: "text-sm text-left py-1", children: action }, index))) })] }), _jsx(Button, { onClick: resetGame, size: "lg", children: "Play Again" })] }) }));
}
