# Truth or AI Game - Design Guidelines

## Design Approach
**Reference-Based Approach** - Gaming/Interactive Entertainment
Drawing inspiration from modern multiplayer gaming platforms like Discord, Kahoot, and Among Us for their engaging real-time multiplayer experiences and clear game state communication.

## Core Design Elements

### Color Palette
**Dark Mode Primary** (default):
- Background: 220 15% 12%
- Surface: 220 15% 18%
- Primary: 260 95% 65% (vibrant purple for gaming appeal)
- Secondary: 200 90% 55% (cyan for AI elements)
- Success: 120 60% 50%
- Warning: 45 90% 60%
- Danger: 0 75% 60%

**Light Mode** (optional toggle):
- Background: 220 15% 98%
- Surface: 220 15% 95%
- Primary/Secondary colors remain consistent for brand recognition

### Typography
- **Primary**: Inter or Poppins via Google Fonts CDN
- **Headers**: Bold weights (600-700) for game titles and scores
- **Body**: Regular (400) and medium (500) for game content
- **Monospace**: JetBrains Mono for lobby codes and technical elements

### Layout System
**Tailwind Spacing Units**: 2, 4, 6, 8, 12, 16
- Consistent spacing creates rhythm and hierarchy
- Mobile-first responsive design with breakpoints at sm, md, lg

### Component Library

#### Navigation & Layout
- **Header**: Fixed top bar with game logo, lobby code display, and player count
- **Sidebar**: Collapsible player list with scores and current roles
- **Main Area**: Centered game content with max-width constraints

#### Core Game Components
- **Lobby Card**: Clean card design for lobby creation/joining
- **Statement Display**: Large, readable cards for truth/AI statements
- **Voting Interface**: Clear button selection with visual feedback
- **Score Display**: Real-time leaderboard with animated updates
- **Game Status**: Prominent status indicators for current game phase

#### Interactive Elements
- **Buttons**: Rounded corners (rounded-lg), clear hover states
- **Input Fields**: Dark mode compatible with subtle borders
- **Vote Cards**: Clickable statement cards with selection highlighting
- **Loading States**: Skeleton loaders for AI generation phases

#### Real-time Feedback
- **Toast Notifications**: For player joins, round updates, and game events
- **Progress Indicators**: For waiting states and round timers
- **Live Badges**: Show "Truth Teller," "Voting," "Waiting" states

### Game-Specific Design Patterns

#### Lobby Experience
- Welcome screen with game explanation
- Simple lobby creation with shareable codes
- Player avatar placeholders with ready states

#### Gameplay Interface
- Clear phase indicators (Submit → Vote → Reveal)
- Statement presentation with equal visual weight
- Immediate visual feedback for selections
- Celebration animations for correct guesses

#### Results & Scoring
- Clear reveal animations showing correct answer
- Score increment animations
- Round summary before next round begins

### Visual Hierarchy
- **High Priority**: Current game action, active statements, voting buttons
- **Medium Priority**: Player list, scores, game status
- **Low Priority**: Settings, help text, background elements

### Accessibility
- High contrast ratios in both light and dark modes
- Clear focus indicators for keyboard navigation
- Screen reader friendly game state announcements
- Color-blind friendly status indicators

### Mobile Considerations
- Touch-friendly button sizes (minimum 44px)
- Simplified layout for smaller screens
- Swipe gestures for statement cards
- Optimized keyboard for text input

This design creates an engaging, modern gaming experience that clearly communicates game state while maintaining the excitement and social interaction central to multiplayer party games.