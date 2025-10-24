# Draft - A League-inspired Pick/Ban Agreement System

A collaborative decision-making tool inspired by competitive gaming draft systems. Perfect for groups trying to reach consensus on movies, restaurants, activities, or any shared decision.

## Features

- **Multi-player Support** - Add unlimited players to participate in the decision
- **Strategic Ban Phase** - Take turns eliminating options you don't want
- **Fair Pick System** - Each player gets equal picks after banning
- **Customizable Rules** - Configure picks per player and ban rounds
- **Game History** - Track all bans and picks throughout the session
- **Beautiful UI** - Built with React, TypeScript, and Tailwind CSS using shadcn/ui components

## Live Demo

Visit [iijc.dev/draft](https://iijc.dev/draft) to try it out!

## Tech Stack

- **React 19** - Modern React with latest features
- **TypeScript** - Type-safe development
- **Vite** - Lightning-fast build tool
- **Tailwind CSS** - Utility-first styling
- **shadcn/ui** - Beautiful, accessible component library

## Development

### Prerequisites

- Node.js 16+
- npm or yarn

### Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
```

## How to Use

1. **Setup Phase**

   - Add 2+ players
   - Add 3+ options (movies, restaurants, etc.)
   - Configure game settings (picks per player, ban rounds)

2. **Ban Phase**

   - Players take turns banning options they don't want
   - Continue for the configured number of ban rounds

3. **Pick Phase**

   - Players select their preferred options from what remains
   - Each player gets their configured number of picks

4. **Results**
   - View the final selections
   - See complete game history

## Project Structure

```
pickban/
├── src/
│   ├── App.tsx          # Main game logic and UI
│   ├── main.tsx         # App entry point
│   └── index.css        # Global styles with Tailwind
├── components/
│   └── ui/              # shadcn/ui components
├── public/              # Static assets
└── dist/                # Production build
```

## License

MIT

## Contributing

Feel free to open issues or submit PRs!
