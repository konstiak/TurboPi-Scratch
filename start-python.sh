#!/bin/bash

# TurboPi Scratch Web Application - Python Startup Script
# This script sets up the Python environment and starts the Flask server

echo "🤖 Starting TurboPi Scratch Web Application (Python)"

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "📦 Creating Python virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
echo "🔄 Activating virtual environment..."
source venv/bin/activate

# Install dependencies if needed
if [ ! -f "venv/pyvenv.cfg" ] || ! pip show Flask >/dev/null 2>&1; then
    echo "⬇️  Installing Python dependencies..."
    pip install Flask Flask-SocketIO Flask-CORS
    
    # Try to install optional dependencies
    echo "⬇️  Installing optional dependencies..."
    pip install opencv-python numpy Pillow 2>/dev/null || echo "⚠️  Optional dependencies skipped (OpenCV, NumPy, Pillow)"
fi

# Check for test mode
if [ "$1" = "test" ]; then
    echo "🧪 Starting in test mode..."
    export TURBOPI_TEST_MODE=true
    export NODE_ENV=test
fi

# Start the server
echo "🚀 Starting Python Flask server..."
python3 server.py