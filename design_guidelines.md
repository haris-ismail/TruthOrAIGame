# Truth or AI Game - Design Guidelines

## Design Approach
**Reference-Based Approach** - Modern Gaming Platforms
Drawing inspiration from Discord, Kahoot, and Among Us for engaging real-time multiplayer experiences with clear game state communication and modern gaming aesthetics.

## Core Design Elements

### Color Palette
**Dark Mode Primary** (default gaming aesthetic):
- Background: 220 15% 8%
- Surface: 220 15% 12%
- Card Surface: 220 15% 16%
- Primary: 260 95% 65% (vibrant purple)
- Secondary: 180 85% 55% (cyan for AI elements)
- Success: 142 76% 36%
- Warning: 38 92% 50%
- Danger: 0 84% 60%
- Text Primary: 220 15% 95%
- Text Secondary: 220 10% 70%

### Typography
- **Primary**: Inter via Google Fonts CDN
- **Display**: Poppins for game titles and major headings (600-700 weight)
- **Monospace**: JetBrains Mono for lobby codes and technical displays
- **Hierarchy**: 3xl for game titles, xl for section headers, base for body text

### Layout System
**Tailwind Spacing**: 2, 4, 6, 8, 12, 16
- Mobile-first responsive with breakpoints: sm (640px), md (768px), lg (1024px)
- Container max-widths: sm (640px), md (768px), lg (896px)

### Component Library

#### Navigation & Game Structure
- **Header**: Fixed top navigation with game logo, lobby code badge, and player count indicator
- **Sidebar**: Collapsible player list with avatars, scores, and role badges
- **Game Area**: Centered content with breathing room and card-based layouts

#### Core Gaming Components
- **Lobby Cards**: Rounded-xl cards with subtle borders and hover effects
- **Statement Cards**: Large interactive cards for truth/AI statements with clear selection states
- **Voting Interface**: Prominent action buttons with loading states and visual feedback
- **Score Dashboard**: Real-time leaderboard with animated score updates
- **Phase Indicators**: Clear status badges showing current game phase

#### Interactive Elements
- **Primary Buttons**: Purple gradient backgrounds with rounded-lg corners
- **Secondary Buttons**: Outlined cyan borders with transparent backgrounds
- **Input Fields**: Dark surfaces with subtle cyan focus rings
- **Vote Selection**: Card highlighting with purple accent borders
- **Loading States**: Skeleton animations and progress indicators

#### Host Settings UI
- **Settings Panel**: Slide-out or modal interface for game configuration
- **Toggle Controls**: Custom switches for game options
- **Slider Controls**: Round duration, player limits, difficulty settings
- **Game Presets**: Quick setup cards for different game modes

#### Real-time Feedback
- **Toast Notifications**: Slide-in messages for player actions and game events
- **Live Badges**: "Truth Teller," "Voting," "Waiting" with appropriate colors
- **Progress Bars**: Round timers and loading states with purple fills
- **Celebration Effects**: Subtle particle effects for correct guesses

### Game Flow Design Patterns

#### Lobby Experience
- Welcome hero section with game explanation
- Lobby creation form with shareable code generation
- Player grid with avatar placeholders and ready indicators
- Host controls clearly separated from player view

#### Active Gameplay
- Clear phase headers: "Submit Statements" → "Vote" → "Results"
- Equal visual weight for truth vs AI statements
- Immediate selection feedback with micro-animations
- Round summary cards before progression

#### Results & Scoring
- Reveal animations showing correct answers
- Score increment counters with celebratory colors
- Player ranking updates with smooth transitions

### Visual Hierarchy
- **Critical**: Active voting buttons, current statements, phase status
- **Important**: Player scores, lobby code, timer displays
- **Supporting**: Settings access, help text, background game state

### Gaming Aesthetic Details
- **Card Design**: Subtle shadows, rounded corners, interactive hover states
- **Badges**: Pill-shaped status indicators with icon + text
- **Gradients**: Subtle purple-to-darker gradients on primary actions
- **Borders**: Thin cyan accents on interactive elements
- **Spacing**: Generous whitespace for clear focus and reduced cognitive load

### Accessibility & Performance
- High contrast ratios (4.5:1 minimum) in dark theme
- Keyboard navigation with visible focus indicators
- Screen reader announcements for game state changes
- Touch targets minimum 44px for mobile interaction
- Optimized loading states during AI generation phases

This design creates a polished gaming experience that balances modern aesthetics with clear functionality, ensuring players can focus on the social interaction while maintaining engagement through thoughtful visual design.