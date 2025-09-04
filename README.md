# Triangle Hotel - Full Stack Application

A modern hotel booking application built with React frontend and Node.js backend.

## Project Structure

```
triangle-hotel/
├── frontend/          # React + Vite frontend application
├── backend/           # Node.js + Express backend API
├── supabase/          # Database configuration and migrations
└── README.md          # This file
```

## Technologies Used

### Frontend
- **React** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Tailwind CSS** - Styling
- **shadcn/ui** - UI components
- **React Router** - Client-side routing

### Backend
- **Node.js** - Runtime environment
- **Express** - Web framework
- **Supabase** - Database and authentication
- **JWT** - Authentication tokens

## Quick Start

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd triangle-hotel
   ```

2. **Install all dependencies**
   ```bash
   npm run install:all
   ```

3. **Set up environment variables**
   - Copy `.env.example` to `.env` in both frontend and backend directories
   - Update the variables with your configuration

4. **Start development servers**
   ```bash
   # Start both frontend and backend
   npm run dev
   
   # Or start them separately
   npm run dev:frontend  # Frontend only
   npm run dev:backend   # Backend only
   ```

## Available Scripts

### Root Level (Manages both frontend and backend)
- `npm run dev` - Start both frontend and backend in development mode
- `npm run build` - Build both frontend and backend for production
- `npm run start` - Start both applications in production mode
- `npm run install:all` - Install dependencies for all projects

### Frontend Only
- `npm run dev:frontend` - Start frontend development server
- `npm run build:frontend` - Build frontend for production
- `npm run start:frontend` - Start frontend in production mode

### Backend Only
- `npm run dev:backend` - Start backend development server
- `npm run build:backend` - Build backend for production
- `npm run start:backend` - Start backend in production mode

## Development

### Frontend Development
The frontend is located in the `frontend/` directory and runs on `http://localhost:5173` by default.

### Backend Development
The backend is located in the `backend/` directory and runs on `http://localhost:3000` by default.

### Database
The application uses Supabase as the database. Configuration is in the `supabase/` directory.

## Deployment

### Frontend Deployment
The frontend can be deployed to any static hosting service like:
- Vercel
- Netlify
- GitHub Pages

### Backend Deployment
The backend can be deployed to:
- Heroku
- Railway
- DigitalOcean App Platform
- AWS EC2

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details
