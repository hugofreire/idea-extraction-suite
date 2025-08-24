#!/bin/bash

# Idea Extraction Suite - Development Setup Script
# Cleans ports and prepares development environment

echo "🚀 Idea Extraction Suite - Development Setup"
echo "============================================="

echo ""
echo "🔧 Step 1: Cleaning development ports..."

# Kill processes on development ports
echo "   🎯 Killing processes on ports 3001, 5173, 3002..."
lsof -ti:3001,5173,3002 | xargs kill -9 2>/dev/null || true

# Wait a moment for processes to clean up
sleep 1

# Check if ports are now free
echo "   ✅ Checking port status..."
if lsof -i:3001 >/dev/null 2>&1; then
    echo "   ⚠️  Port 3001 still in use"
else
    echo "   ✅ Port 3001 is free"
fi

if lsof -i:5173 >/dev/null 2>&1; then
    echo "   ⚠️  Port 5173 still in use"
else
    echo "   ✅ Port 5173 is free"
fi

echo ""
echo "🔧 Step 2: Checking Redis status..."
if pgrep redis-server >/dev/null; then
    echo "   ✅ Redis is running"
else
    echo "   ⚠️  Redis not running. Starting Redis..."
    if command -v redis-server >/dev/null 2>&1; then
        redis-server --daemonize yes
        echo "   ✅ Redis started in background"
    else
        echo "   ❌ Redis not installed. Install with: brew install redis"
    fi
fi

echo ""
echo "🔧 Step 3: Checking environment..."

# Check for .env file
if [ -f ".env" ]; then
    echo "   ✅ .env file found"
else
    echo "   ⚠️  .env file not found - Google Ads API may not work"
fi

# Check if packages are installed
if [ -d "node_modules" ]; then
    echo "   ✅ Node modules installed"
else
    echo "   ⚠️  Node modules not found. Running pnpm install..."
    pnpm install
fi

echo ""
echo "🎉 Setup complete! Ready to start development."
echo ""
echo "📋 Next steps:"
echo "   1. Start web viewer: cd packages/web-viewer && npm run dev"
echo "   2. Frontend will be at: http://localhost:5173/"
echo "   3. Backend API will be at: http://localhost:3001/api/"
echo ""
echo "🔧 Or run specific services:"
echo "   • Problem extraction: cd packages/data-pipeline && npx tsx src/scripts/problem-finder.ts ../../data/datasets/test-single.jsonl"
echo "   • Market research: cd packages/market-research && ./bin/keyword-trend.js \"coffee\" --geo=2840"
echo ""