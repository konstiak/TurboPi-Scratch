# TurboPi Scratch Web Application

A web-based Scratch-like programming interface for controlling the TurboPi robot on Raspberry Pi 4. This application provides an intuitive block-based programming environment accessible through any web browser on your local network.

**🧪 Now includes full testing mode support for development on macOS, Windows, and Linux!**

**🌐 Internationalization support: English and Slovak languages available!**

## Features

### 🎯 Motion Control
- Forward, backward, left, right movement
- Rotation controls (left/right)
- Speed adjustment (0-100%)
- Distance-based movement
- Stop command

### 📷 Camera Control
- Pan and tilt camera movement
- Color detection (red, green, blue, yellow)
- Object tracking
- Camera centering

### 🔍 Sensor Integration
- Ultrasonic distance sensor
- 4-channel line follower
- Battery level monitoring
- Real-time sensor data display

### 💡 LED Control
- LED on/off
- Color selection (red, green, blue, yellow, purple, cyan, white)
- Blinking patterns

### 🧱 Programming Blocks
- Drag-and-drop block interface
- Control structures (if/else, loops, wait)
- Logic and math operations
- Variable support
- Save/load projects

### 🌐 Internationalization
- **Language switch** in top panel
- **English** and **Slovak** translations
- Automatic language detection and storage
- All UI elements and blocks translated
- Easy to add new languages

## Hardware Requirements

- **Robot**: TurboPi robot kit with Raspberry Pi 4
- **Sensors**: Ultrasonic sensor, line follower, camera module
- **Network**: WiFi connection for web interface access

## Software Requirements

### On Raspberry Pi 4:
- Raspberry Pi OS (Bullseye or newer)
- Python 3.8+ with Flask and dependencies
- GPIO access libraries

### Required Python packages:
```bash
pip3 install -r requirements.txt
```

### Optional Node.js packages (for legacy support):
```bash
npm install express socket.io cors ws
```

## Testing Mode (Development)

**🧪 Test the application on macOS, Windows, or Linux without robot hardware!**

### Quick Start for Testing:

1. **Clone the project:**
   ```bash
   git clone <repository-url> turbopi-scratch
   cd turbopi-scratch
   ```

2. **Start the application (automatic setup):**
   ```bash
   # Python server (recommended)
   ./start-python.sh test
   
   # OR use npm scripts
   npm run test:macos
   ```

3. **Alternative setup:**
   ```bash
   # Test application structure (requires Node.js)
   npm run test:structure
   
   # Test functionality (requires Node.js)
   npm run test:functionality
   ```

4. **Open browser:**
   Navigate to `http://localhost:3000`

### Testing Features:
- **🤖 Simulated Robot:** Full robot simulation with position tracking
- **📊 Realistic Sensors:** Predictable sensor data patterns
- **🎯 Visual Feedback:** Position and movement logging
- **⚡ Fast Updates:** Faster response times for development
- **🔧 Cross-Platform:** Works on macOS, Windows, Linux

### Testing Scripts:
```bash
# Quick launch on macOS
./test-macos.sh

# Available npm scripts
npm run test:structure     # Validate file structure
npm run test:functionality # Test robot controller
npm run test:macos        # Start with live reload
npm run test             # Start without live reload
```

## Production Installation (Raspberry Pi)

### 1. Clone or copy the project to your Raspberry Pi:
```bash
git clone <repository-url> turbopi-scratch
cd turbopi-scratch
```

### 2. Quick setup (recommended):
```bash
# Automatic setup and start
./start-python.sh
```

### 3. Manual setup (alternative):
```bash
# Install Python dependencies
pip3 install -r requirements.txt

# Make scripts executable
chmod +x start-python.sh
chmod +x lib/opencv_commands.py
```

### 5. Enable I2C and Camera (if not already enabled):
```bash
sudo raspi-config
# Enable I2C interface
# Enable Camera interface
```

## Deployment Modes

The application automatically detects the environment and runs in the appropriate mode:

### 🧪 **Testing Mode** (macOS/Windows/Linux)
- **Purpose:** Development and testing without hardware
- **Features:** Robot simulation, predictable sensors, enhanced logging
- **Start:** `npm run test:macos` or `./test-macos.sh`
- **Detection:** `TURBOPI_TEST_MODE=true` environment variable

### 🖥️ **Simulation Mode** (Any Linux system)
- **Purpose:** Demo mode on non-Raspberry Pi Linux systems
- **Features:** Basic robot simulation with random sensor data
- **Start:** `npm start` (on non-RPi Linux)
- **Detection:** Automatic when `/proc/cpuinfo` doesn't contain Raspberry Pi info

### 🤖 **Hardware Mode** (Raspberry Pi)
- **Purpose:** Real robot control on TurboPi hardware
- **Features:** Full GPIO control, real sensors, camera integration
- **Start:** `npm start` (on Raspberry Pi)
- **Detection:** Automatic when running on Raspberry Pi hardware

## Usage

### For Testing/Development:
```bash
# Quick test on any platform (Python - recommended)
./start-python.sh test

# OR use Node.js scripts
npm run test:functionality  # Test basic functionality
npm run test:macos          # Start with live reload
```

### For Production (Raspberry Pi):
```bash
# Python server (recommended)
./start-python.sh

# OR Node.js server (legacy)
npm start               # Standard startup
npm run dev            # Development with auto-reload
```

### Access the web interface:
Open a web browser and navigate to:
- **Local access:** `http://localhost:3000`
- **Network access:** `http://[DEVICE_IP]:3000`

### Programming with blocks:
1. Drag blocks from the toolbox to the workspace
2. Connect blocks to create programs
3. Click "Run Code" to execute on the robot
4. Monitor robot status and sensor data in the sidebar
5. Save/load projects as needed

## Development

### Running in development mode:
```bash
npm run dev
```

### Building for production:
```bash
npm run build
```

## Block Categories

### 🎯 Motion
- Basic movement commands
- Speed control
- Distance-based movement

### 📷 Camera
- Camera positioning
- Computer vision features
- Color detection

### 🔍 Sensors
- Read sensor values
- Obstacle detection
- Line following

### 💡 LEDs
- Light control
- Color selection
- Blinking patterns

### ⏱️ Control
- Program flow control
- Timing functions
- Loops and conditions

### 🔢 Logic & Math
- Comparison operations
- Boolean logic
- Mathematical calculations

## Network Configuration

The application runs on port 3000 and binds to all network interfaces (`0.0.0.0`), making it accessible from any device on your local network.

### Finding your Raspberry Pi's IP address:
```bash
hostname -I
```

## Troubleshooting

### Camera not working:
- Ensure camera module is properly connected
- Check if camera is enabled in raspi-config
- Verify camera permissions

### Sensors not reading:
- Check GPIO connections
- Ensure I2C is enabled
- Verify sensor power supply

### Network access issues:
- Check firewall settings
- Verify network connectivity
- Ensure correct IP address

### Permission errors:
- Run with sudo if GPIO access is denied
- Check file permissions for Python scripts

## File Structure

```
turbopi-scratch/
├── server.py              # Main Python Flask server (recommended)
├── server.js              # Legacy Node.js server
├── turbopi_controller.py  # Pure Python robot controller
├── start-python.sh        # Python server startup script
├── requirements.txt       # Python dependencies (for Raspberry Pi)
├── requirements-dev.txt   # Python dependencies (for development)
├── package.json           # Node.js dependencies (legacy)
├── public/                # Web interface files
│   ├── index.html         # Main HTML page
│   ├── style.css          # Stylesheet
│   ├── app.js            # Client-side JavaScript
│   └── turbopi-blocks.js  # Blockly block definitions
├── lib/                   # Legacy server-side modules
│   ├── turbopi-controller.js  # Legacy Node.js robot control
│   └── opencv_commands.py     # Computer vision scripts
└── README.md             # This file
```

## API Endpoints

The application uses WebSocket communication for real-time robot control:

- `execute_blocks`: Execute a sequence of blocks
- `robot_command`: Send individual commands
- `get_sensor_data`: Request current sensor readings

## Safety Notes

⚠️ **Important Safety Guidelines:**
- Always supervise robot operation
- Ensure adequate space for robot movement
- Keep hands away from moving parts
- Monitor battery level during operation
- Use emergency stop button when needed

## Contributing

This project is designed for educational use with the TurboPi robot platform. Feel free to extend functionality or adapt for other robot platforms.

## License

This project is open source and available under the MIT License.