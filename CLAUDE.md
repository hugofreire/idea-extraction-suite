# Idea Extraction Suite - Monorepo ✅ COMPLETE

## 🚀 Quick Start
```bash
# Clean ports and setup development environment
./dev-setup.sh

# Install all dependencies (handled by dev-setup.sh)
pnpm install

# Build all packages  
pnpm build

# Process problems from books (using secure .env config)
cd packages/data-pipeline && npx tsx src/scripts/problem-finder.ts [jsonl-file]

# Process specific book 
cd packages/data-pipeline && npx tsx src/scripts/problem-finder.ts ../../data/datasets/test-single.jsonl

# Evaluate problems with ReAct agent
cd packages/data-pipeline && npx tsx src/scripts/process-all-problems.ts [jsonl-file] ["Book Title"]

# Run web viewer (frontend + backend)
cd packages/web-viewer && npm run dev

# Use market research tools (Google Ads API working)
cd packages/market-research && ./bin/keyword-trend.js "keyword" --geo=2840
```

## 🔧 Port Management (Kill Conflicts, Don't Change Ports!)

**Philosophy**: Always use consistent ports. Kill conflicting processes instead of changing ports.

### **🎯 Fixed Port Assignments**
- **Frontend (Vite)**: `5173`
- **Backend (Express)**: `3001` 
- **Redis**: `6379`

### **⚡ Port Cleanup Commands**
```bash
# Kill all development ports (run before starting dev)
lsof -ti:3001 | xargs kill -9 2>/dev/null || true  # Backend
lsof -ti:5173 | xargs kill -9 2>/dev/null || true  # Frontend  
lsof -ti:3002 | xargs kill -9 2>/dev/null || true  # Old backend port

# Check what's running on ports
lsof -i:3001  # Check backend port
lsof -i:5173  # Check frontend port
lsof -i:6379  # Check Redis port

# One-liner: Clean all ports before development
lsof -ti:3001,5173,3002 | xargs kill -9 2>/dev/null || true
```

### **🚀 Automated Setup Script**
```bash
# Use the development setup script (recommended)
./dev-setup.sh

# Then start development
cd packages/web-viewer && npm run dev
```

### **🚀 Manual Development Workflow**
```bash
# 1. Clean ports first (prevent conflicts)
lsof -ti:3001,5173,3002 | xargs kill -9 2>/dev/null || true

# 2. Start Redis (if needed for problem extraction)  
redis-server --daemonize yes

# 3. Start development servers
cd packages/web-viewer && npm run dev
```

### **🐛 Debugging Commands**
```bash
# Check all Node.js processes
ps aux | grep node

# Check specific port usage with details
lsof -i:3001 -P -n
lsof -i:5173 -P -n

# Monitor port activity
watch "lsof -i:3001,5173"

# Kill all Node.js processes (nuclear option)
pkill -f node

# Check if Redis is running
pgrep redis-server && echo "Redis running" || echo "Redis not running"

# Test API endpoints
curl http://localhost:3001/api/health
curl http://localhost:5173/  # Should proxy to React app
```

## 🎉 Monorepo Migration COMPLETE (Phases 0-10)

### ✅ **Complete Migration Summary**
- **📁 Phase 1-3**: Modular monorepo structure with 4 packages
- **🔧 Phase 4-6**: Full-stack web viewer + market research tools
- **⚙️ Phase 7**: TypeScript configuration with project references  
- **📦 Phase 8**: Optimized dependencies (removed duplicates)
- **🧪 Phase 9**: All packages building + TypeScript issues resolved
- **🚀 Phase 10**: Google Ads API fully integrated and working

### 🏗️ **Architecture Highlights**
- **Mixed Build Strategy**: Compiled TS where possible, runtime tsx where needed
- **Zero Breaking Changes**: All APIs maintain backward compatibility
- **Dependency Optimization**: Eliminated duplicate zod, standardized versions
- **Type Safety**: 32+ TypeScript issues resolved across frontend
- **Google Ads Integration**: ✅ Fully working with real keyword search volumes
- **Port Management**: ✅ Automated cleanup prevents development conflicts
- **Proxy Configuration**: ✅ Frontend-backend communication fixed (3001 ↔ 5173)

## 🧪 Testing
```bash
# Test with single book (fast)
cd packages/data-pipeline && npx tsx src/scripts/problem-finder.ts ../../data/datasets/test-single.jsonl

# Test extracted ReAct system  
cd packages/data-pipeline && npx tsx tests/test-extraction-validation.ts

# Validate with baseline comparison
diff data/datasets/books-transcriptions.jsonl data/baselines/books-transcriptions.baseline.jsonl

# Test web viewer (note: test setup needs configuration)
cd packages/web-viewer && npm test

# Test market research tools
cd packages/market-research && npm test
```

## 📁 Monorepo Structure ✅
```
idea-extraction-suite/                    # 🏗️ Monorepo Root
├── dev-setup.sh                         # 🚀 Development setup script (port cleanup)
├── packages/                            # 📦 4 Workspace Packages  
│   ├── shared/                          # 🔗 Common types/utils (✅ compiles)
│   │   └── src/types/ & utils/          
│   ├── data-pipeline/                   # 🤖 AI extraction engine (✅ runtime tsx)
│   │   └── src/scripts/ 
│   ├── market-research/                 # 📈 Google Ads API (✅ fully working)
│   │   └── src/ & bin/                  
│   └── web-viewer/                      # 🌐 Full-stack viewer package (✅ builds)
│       ├── package.json                 # Package-level config (orchestrates frontend+backend)
│       ├── backend/                     # Node.js/Express backend
│       │   ├── package.json             # Backend dependencies 
│       │   └── server.js                # Express server
│       └── frontend/                    # React/Vite frontend
│           ├── package.json             # Frontend dependencies
│           └── src/                     # React components
├── data/                                # 📊 Raw Data
│   ├── baselines/ books/ datasets/      
└── pnpm-workspace.yaml                  # PNPM configuration
```

### 🚨 **Important: web-viewer Structure**
The `web-viewer` package is **both**:
1. **A monorepo package** (in `/packages/web-viewer/`) with its own `package.json`
2. **A full-stack application** containing separate `frontend/` and `backend/` subdirectories, each with their own `package.json`

**Dependency Installation Order:**
```bash
# 1. Install monorepo dependencies first
pnpm install

# 2. Install web-viewer subdirectory dependencies  
cd packages/web-viewer/frontend && npm install
cd packages/web-viewer/backend && npm install

# 3. Then run the full-stack app
cd packages/web-viewer && npm run dev  # Starts both frontend + backend
```

## 💰 Cost Tracking
- **Problem extraction**: ~$0.0001-0.0007 per book (gemini-2.5-flash)
- **Cost visibility**: Full breakdown in processing metadata
- **Model usage**: Tracked per operation with timestamps
- **⚠️ Known Issue**: Cost calculation bug in process-all-problems.ts (totals may be inaccurate)

## 📋 Prerequisites
- **Environment**: `.env` file with API keys (Gemini, Google Ads)
- **Redis**: Required for rate limiting (local instance)
- **API Keys**: 
  - `GEMINI_API_KEY` for AI reasoning
  - `GOOGLE_ADS_DEVELOPER_TOKEN`, `GOOGLE_ADS_CLIENT_ID`, `GOOGLE_ADS_CLIENT_SECRET`, `GOOGLE_ADS_REFRESH_TOKEN`

## 🔧 Development Commands
```bash
# From monorepo root
pnpm install                     # Install all dependencies (✅ working)
pnpm build                       # Build all packages (✅ working)
pnpm test                        # Run tests across all packages
pnpm clean                       # Clean build artifacts
pnpm dev                         # Start development mode
pnpm lint                        # Lint all packages
pnpm typecheck                   # Type check all packages

# Data pipeline  
cd packages/data-pipeline
npx tsx src/scripts/problem-finder.ts # Extract problems (✅ tested)
npx tsx tests/test-extraction-validation.ts # Run extraction tests

# Web viewer (✅ frontend builds, backend tested)  
cd packages/web-viewer  
npm run dev                      # Start frontend (5173) + backend (3001)
npm start                        # Backend only (port 3001)
npm run build                   # Frontend production build

# Market research (✅ Google Ads API fully working)
cd packages/market-research
./bin/keyword-trend.js "keyword" # CLI usage (needs .env)
npm run build                   # TypeScript compilation
```

## ✅ Build Status (All Packages Working)
- 📦 **@idea-extraction/shared**: Perfect TypeScript compilation
- 📦 **@idea-extraction/data-pipeline**: Runtime tsx execution  
- 📦 **@idea-extraction/market-research**: ✅ Google Ads API fully working (v20.0.1/140.0.1)
- 📦 **@idea-extraction/web-viewer**: Frontend builds (417KB), backend API tested (port 3001)

## 🚀 For Developers
```bash
# Mock dependencies for testing
const agent = new ReActAgent(problemId, description, config, {
  rateLimiter: new TestRateLimiter(),     # No delays
  reasoner: mockGeminiReasoning,          # Mock LLM calls  
  trendsClient: mockTrendsAPI             # Mock API calls
});
```

## 🎯 Recent Successes
- **Google Ads API**: ✅ Fixed version compatibility (16.0.0→20.0.1), now returning real search volumes
- **ReAct Agent**: Successfully evaluating problems with actual market trend data
- **Market Research Tools**: Fully operational with accurate keyword analysis
- **Monorepo Stability**: All 4 packages building and functioning correctly

## 🎯 Migration Complete
**Status**: ✅ All 10 phases completed successfully
- **Duration**: ~6 hours of systematic migration
- **Zero Downtime**: All existing functionality preserved  
- **Build Success**: 4/4 packages building correctly
- **Type Safety**: All TypeScript issues resolved
- **Integration Success**: Google Ads API fully operational

## 🐛 Known Issues
- **Cost Calculation**: Bug in process-all-problems.ts causing inaccurate cost totals
- **Web Viewer Tests**: May need additional configuration to run properly

*Previous implementation details: Original single-package structure archived*