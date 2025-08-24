# Idea Extraction Suite

A monorepo containing tools for extracting business ideas from book transcriptions, analyzing market trends, and visualizing insights through a web interface.

## 🚀 Quick Start

```bash
# Install dependencies
pnpm install

# Extract problems from books
cd packages/data-pipeline && npx tsx src/scripts/problem-finder.ts ../../data/datasets/test-single.jsonl

# Start web viewer
cd packages/web-viewer && npm start

# Research keyword trends  
cd packages/market-research && ./bin/keyword-trend.js "productivity tools"
```

## 📦 Packages

- **[`@idea-extraction/shared`](packages/shared)** - Common types and utilities
- **[`@idea-extraction/data-pipeline`](packages/data-pipeline)** - Business problem extraction and evaluation
- **[`@idea-extraction/web-viewer`](packages/web-viewer)** - React frontend + Node.js backend for data visualization
- **[`@idea-extraction/market-research`](packages/market-research)** - Google Ads API integration for keyword trend analysis

## 🏗️ Architecture

```
📦 idea-extraction-suite/
├── 🔧 packages/
│   ├── shared/           # Common TypeScript types
│   ├── data-pipeline/    # AI-powered problem extraction
│   ├── web-viewer/       # Full-stack web application
│   └── market-research/  # Google Ads API tools
├── 📊 data/
│   ├── books/           # Input: Book transcriptions
│   ├── datasets/        # Output: JSONL problem datasets
│   └── baselines/       # Testing: Validation baselines
└── 📝 docs/             # Documentation
```

## 🛠️ Development

### Prerequisites
- Node.js 18+
- PNPM 8+
- TypeScript 5+

### Setup
```bash
# Clone and install
git clone <repo>
cd idea-extraction-suite
pnpm install

# Set up environment variables (see individual package READMEs)
cp packages/data-pipeline/.env.example packages/data-pipeline/.env
cp packages/market-research/.env.example packages/market-research/.env
```

### Common Commands
```bash
pnpm build          # Build all packages
pnpm test           # Run all tests
pnpm clean          # Clean build artifacts
pnpm dev            # Start development servers
```

## 🎯 Workflows

### 1. Extract Business Problems
```bash
cd packages/data-pipeline
npx tsx src/scripts/problem-finder.ts ../../data/datasets/books-transcriptions.jsonl
```

### 2. Evaluate Market Potential
```bash
cd packages/data-pipeline  
npx tsx src/scripts/process-all-problems.ts ../../data/datasets/books-transcriptions.jsonl
```

### 3. Visualize Results
```bash
cd packages/web-viewer
npm start
# Open http://localhost:3002
```

### 4. Research Keywords
```bash
cd packages/market-research
./bin/keyword-trend.js "time management" --geo=2840
```

## 🔧 Configuration

Each package has its own configuration:

- **Data Pipeline**: `.env` with Gemini API keys
- **Market Research**: `.env` with Google Ads API credentials  
- **Web Viewer**: Port configuration in `package.json`

## 🧪 Testing

```bash
# Test individual packages
cd packages/data-pipeline && npm test
cd packages/web-viewer && npm test
cd packages/market-research && npm test

# Integration testing
pnpm test
```

## 📊 Data Pipeline

The core workflow processes book transcriptions through multiple stages:

1. **Problem Extraction** → Identify business problems from text
2. **Market Research** → Analyze keyword trends via Google Ads API
3. **Evaluation** → Score business potential using ReAct agents
4. **Visualization** → Display insights in web interface

## 💰 Cost Tracking

- **Problem extraction**: ~$0.0001-0.0007 per book (Gemini 2.5 Flash)
- **Market evaluation**: ~$0.01-0.02 per problem (includes trend analysis)
- **Monthly usage**: Typically <$5 for development workloads

## 🚀 Production Deployment

```bash
# Build all packages
pnpm build

# Deploy web viewer
cd packages/web-viewer
npm run build
# Deploy to your hosting platform

# Set up data pipeline as scheduled jobs
cd packages/data-pipeline
# Configure cron jobs or cloud functions
```

## 📄 License

MIT License - see individual packages for details.

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)  
3. Install dependencies (`pnpm install`)
4. Make changes and test (`pnpm test`)
5. Commit changes (`git commit -m 'Add amazing feature'`)
6. Push to branch (`git push origin feature/amazing-feature`)
7. Create Pull Request

---

For detailed documentation, see individual package READMEs and [CLAUDE.md](CLAUDE.md).