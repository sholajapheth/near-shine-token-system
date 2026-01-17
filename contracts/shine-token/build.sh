#!/bin/bash

# Build script for SHINE Token smart contract

echo "🔨 Building SHINE Token contract..."

# Navigate to contract directory
cd "$(dirname "$0")"

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
  echo "📦 Installing dependencies..."
  yarn install
fi

# Create symlinks for near-sdk-js (yarn workspaces hoists to root)
echo "🔗 Setting up build dependencies..."
if [ ! -d "node_modules/near-sdk-js" ] && [ -d "../../node_modules/near-sdk-js" ]; then
  mkdir -p node_modules
  ABS_ROOT=$(cd ../.. && pwd)
  ln -sf "$ABS_ROOT/node_modules/near-sdk-js" node_modules/near-sdk-js
fi
if [ ! -f "node_modules/.bin/tsc" ] && [ -f "../../node_modules/.bin/tsc" ]; then
  mkdir -p node_modules/.bin
  ln -sf ../../../../node_modules/.bin/tsc node_modules/.bin/tsc
fi

# Build the contract
echo "🏗️  Compiling contract..."
yarn build:release

if [ $? -eq 0 ]; then
  echo "✅ Contract built successfully!"
  echo "📦 Output: build/shine-token.wasm"
else
  echo "❌ Build failed!"
  exit 1
fi
