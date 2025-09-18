#!/bin/bash

# TurboPi Scratch Web App Installation Script
# This script sets up the Python-based application on Raspberry Pi 4

echo "🤖 TurboPi Scratch Web App Installation"
echo "======================================"

# Check if running on Raspberry Pi
if ! grep -q "Raspberry Pi" /proc/cpuinfo 2>/dev/null; then
    echo "⚠️  Warning: This doesn't appear to be a Raspberry Pi"
    echo "   The application will run in simulation mode."
fi

# Update system packages
echo "📦 Updating system packages..."
sudo apt update

# Install Python and system dependencies
echo "🐍 Installing Python and system dependencies..."
sudo apt install -y python3-pip python3-venv python3-dev python3-opencv python3-numpy

# Install Node.js for Blockly frontend dependencies only
if ! command -v node &> /dev/null; then
    echo "🟢 Installing Node.js (for Blockly frontend only)..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt install -y nodejs
else
    echo "✅ Node.js is already installed"
fi

# Create Python virtual environment
echo "🔧 Creating Python virtual environment..."
python3 -m venv venv
source venv/bin/activate

# Install Python packages
echo "📚 Installing Python packages..."
pip install -r requirements.txt

# Install Node.js dependencies (for Blockly frontend)
echo "📦 Installing Blockly frontend dependencies..."
npm install

# Set permissions for scripts
echo "🔧 Setting up permissions..."
chmod +x lib/opencv_commands.py
chmod +x start-python.sh

# Enable I2C and Camera interfaces
echo "⚙️  Configuring Raspberry Pi interfaces..."
if command -v raspi-config &> /dev/null; then
    echo "Please enable the following interfaces manually using 'sudo raspi-config':"
    echo "  - Interfacing Options -> I2C -> Enable"
    echo "  - Interfacing Options -> Camera -> Enable"
    echo "  - Advanced Options -> Expand Filesystem"
    echo ""
    echo "Then reboot your Raspberry Pi."
else
    echo "raspi-config not found - manual configuration may be required"
fi

# Create systemd service file
echo "🔄 Creating systemd service..."
sudo tee /etc/systemd/system/turbopi-scratch.service > /dev/null << EOF
[Unit]
Description=TurboPi Scratch Web Application (Python)
After=network.target

[Service]
Type=simple
User=pi
WorkingDirectory=$(pwd)
Environment=PATH=$(pwd)/venv/bin
ExecStart=$(pwd)/venv/bin/python server.py
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# Enable service
sudo systemctl daemon-reload
sudo systemctl enable turbopi-scratch.service

echo ""
echo "🎉 Installation completed!"
echo ""
echo "Next steps:"
echo "1. Reboot your Raspberry Pi if you enabled new interfaces"
echo "2. Start the application:"
echo "   ./start-python.sh"
echo "   OR"
echo "   source venv/bin/activate && python3 server.py"
echo "   OR"
echo "   sudo systemctl start turbopi-scratch"
echo ""
echo "3. Open your web browser and go to:"
echo "   http://$(hostname -I | awk '{print $1}'):3000"
echo ""
echo "4. Start programming your TurboPi robot! 🚀"
echo ""
echo "💡 For development/testing mode:"
echo "   TURBOPI_TEST_MODE=true python3 server.py"