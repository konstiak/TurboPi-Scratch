const { spawn, exec } = require('child_process');
const fs = require('fs');
const path = require('path');

class TurboPiController {
    constructor() {
        this.platform = this.detectPlatform();
        this.isRaspberryPi = this.platform === 'raspberry-pi';
        this.isTestMode = process.env.NODE_ENV === 'test' || process.env.TURBOPI_TEST_MODE === 'true';
        
        this.motorSpeed = 50; // Default speed (0-100)
        this.cameraPosition = { pan: 90, tilt: 90 }; // Center position
        this.sensorData = {
            ultrasonic: 25,
            lineFollower: [false, false, false, false],
            battery: 87,
            camera: 'Ready',
            motors: 'Stopped'
        };
        
        this.initializeController();
    }

    detectPlatform() {
        const os = require('os');
        const platform = os.platform();
        
        // Check if running on Raspberry Pi
        try {
            if (platform === 'linux') {
                const cpuinfo = fs.readFileSync('/proc/cpuinfo', 'utf8');
                if (cpuinfo.includes('Raspberry Pi') || cpuinfo.includes('BCM')) {
                    return 'raspberry-pi';
                }
                return 'linux';
            }
        } catch (error) {
            // Fallback if can't read cpuinfo
        }
        
        return platform; // 'darwin' for macOS, 'win32' for Windows, etc.
    }

    initializeController() {
        console.log(`🤖 TurboPi Controller initialized on ${this.platform}`);
        
        if (this.isRaspberryPi) {
            console.log('🔧 Hardware mode: Initializing GPIO and sensors...');
            this.initializeGPIO();
            this.startSensorMonitoring();
        } else {
            const mode = this.isTestMode ? 'testing' : 'simulation';
            console.log(`🧪 ${mode.charAt(0).toUpperCase() + mode.slice(1)} mode: Using mock hardware interface`);
            this.startSimulation();
        }
    }

    initializeGPIO() {
        try {
            // Try to initialize GPIO pins for TurboPi
            // This would typically use a library like pigpio or onoff
            console.log('Initializing GPIO for TurboPi robot...');
            
            // GPIO pin assignments for TurboPi (these are typical assignments)
            this.pins = {
                // Motor control pins (via motor driver)
                motorDriver: '/dev/i2c-1', // I2C for motor control
                
                // Servo pins for camera
                servoPan: 18,  // GPIO 18 for camera pan
                servoTilt: 19, // GPIO 19 for camera tilt
                
                // Ultrasonic sensor
                ultrasonicTrig: 23,
                ultrasonicEcho: 24,
                
                // Line follower (I2C interface)
                lineFollowerI2C: 0x78,
                
                // LED pins
                ledPin: 13,
                
                // Battery monitoring (ADC)
                batteryADC: '/sys/class/hwmon/hwmon0/in1_input'
            };
            
        } catch (error) {
            console.error('Failed to initialize GPIO:', error.message);
        }
    }

    async executeCommand(command, parameters = {}) {
        console.log(`Executing command: ${command}`, parameters);

        try {
            switch (command) {
                case 'move_forward':
                    return await this.moveForward();
                case 'move_backward':
                    return await this.moveBackward();
                case 'move_left':
                    return await this.moveLeft();
                case 'move_right':
                    return await this.moveRight();
                case 'rotate_left':
                    return await this.rotateLeft();
                case 'rotate_right':
                    return await this.rotateRight();
                case 'stop':
                    return await this.stop();
                case 'set_speed':
                    return await this.setSpeed(parameters.speed);
                case 'move_distance':
                    return await this.moveDistance(parameters.direction, parameters.distance);
                case 'camera_up':
                    return await this.cameraUp();
                case 'camera_down':
                    return await this.cameraDown();
                case 'camera_left':
                    return await this.cameraLeft();
                case 'camera_right':
                    return await this.cameraRight();
                case 'camera_center':
                    return await this.cameraCenter();
                case 'detect_color':
                    return await this.detectColor(parameters.color);
                case 'track_object':
                    return await this.trackObject();
                case 'led_on':
                    return await this.ledOn();
                case 'led_off':
                    return await this.ledOff();
                case 'led_color':
                    return await this.ledColor(parameters.color);
                case 'led_blink':
                    return await this.ledBlink(parameters.times);
                default:
                    throw new Error(`Unknown command: ${command}`);
            }
        } catch (error) {
            console.error(`Error executing ${command}:`, error.message);
            throw error;
        }
    }

    async executeBlockSequence(blocks) {
        console.log('Executing block sequence:', blocks);
        
        for (const block of blocks) {
            try {
                await this.executeCommand(block.type, block.parameters);
                
                // Small delay between commands to prevent overwhelming the robot
                await this.delay(100);
                
            } catch (error) {
                console.error(`Error in block sequence at ${block.type}:`, error.message);
                throw error;
            }
        }
        
        return 'Block sequence completed';
    }

    // Movement Commands
    async moveForward() {
        if (this.isRaspberryPi) {
            await this.executeMotorCommand([this.motorSpeed, this.motorSpeed, this.motorSpeed, this.motorSpeed]);
        } else {
            this.updateSimulatedPosition('forward');
            this.simulationState.moving = true;
            this.simulationState.movementType = 'forward';
        }
        this.sensorData.motors = 'Moving Forward';
        return 'Moving forward';
    }

    async moveBackward() {
        if (this.isRaspberryPi) {
            await this.executeMotorCommand([-this.motorSpeed, -this.motorSpeed, -this.motorSpeed, -this.motorSpeed]);
        } else {
            this.updateSimulatedPosition('backward');
            this.simulationState.moving = true;
            this.simulationState.movementType = 'backward';
        }
        this.sensorData.motors = 'Moving Backward';
        return 'Moving backward';
    }

    async moveLeft() {
        if (this.isRaspberryPi) {
            // Mecanum wheel movement: left strafe
            await this.executeMotorCommand([-this.motorSpeed, this.motorSpeed, this.motorSpeed, -this.motorSpeed]);
        } else {
            this.updateSimulatedPosition('left');
            this.simulationState.moving = true;
            this.simulationState.movementType = 'left';
        }
        this.sensorData.motors = 'Moving Left';
        return 'Moving left';
    }

    async moveRight() {
        if (this.isRaspberryPi) {
            // Mecanum wheel movement: right strafe
            await this.executeMotorCommand([this.motorSpeed, -this.motorSpeed, -this.motorSpeed, this.motorSpeed]);
        } else {
            this.updateSimulatedPosition('right');
            this.simulationState.moving = true;
            this.simulationState.movementType = 'right';
        }
        this.sensorData.motors = 'Moving Right';
        return 'Moving right';
    }

    async rotateLeft() {
        if (this.isRaspberryPi) {
            await this.executeMotorCommand([-this.motorSpeed, this.motorSpeed, -this.motorSpeed, this.motorSpeed]);
        } else {
            this.updateSimulatedPosition('rotate_left');
            this.simulationState.moving = true;
            this.simulationState.movementType = 'rotate_left';
        }
        this.sensorData.motors = 'Rotating Left';
        return 'Rotating left';
    }

    async rotateRight() {
        if (this.isRaspberryPi) {
            await this.executeMotorCommand([this.motorSpeed, -this.motorSpeed, this.motorSpeed, -this.motorSpeed]);
        } else {
            this.updateSimulatedPosition('rotate_right');
            this.simulationState.moving = true;
            this.simulationState.movementType = 'rotate_right';
        }
        this.sensorData.motors = 'Rotating Right';
        return 'Rotating right';
    }

    async stop() {
        if (this.isRaspberryPi) {
            await this.executeMotorCommand([0, 0, 0, 0]);
        } else {
            this.simulationState.moving = false;
            this.simulationState.movementType = 'stopped';
        }
        this.sensorData.motors = 'Stopped';
        return 'Stopped';
    }

    async setSpeed(speed) {
        this.motorSpeed = Math.max(0, Math.min(100, speed));
        return `Speed set to ${this.motorSpeed}%`;
    }

    async moveDistance(direction, distance) {
        // Calculate time based on distance and current speed
        const timeMs = (distance / this.motorSpeed) * 1000; // Rough estimation
        
        switch (direction) {
            case 'forward':
                await this.moveForward();
                break;
            case 'backward':
                await this.moveBackward();
                break;
            case 'left':
                await this.moveLeft();
                break;
            case 'right':
                await this.moveRight();
                break;
        }
        
        await this.delay(timeMs);
        await this.stop();
        
        return `Moved ${direction} for ${distance}cm`;
    }

    // Camera Commands
    async cameraUp() {
        this.cameraPosition.tilt = Math.min(180, this.cameraPosition.tilt + 15);
        if (this.isRaspberryPi) {
            await this.setServoPosition(this.pins.servoTilt, this.cameraPosition.tilt);
        }
        return `Camera tilted up to ${this.cameraPosition.tilt}°`;
    }

    async cameraDown() {
        this.cameraPosition.tilt = Math.max(0, this.cameraPosition.tilt - 15);
        if (this.isRaspberryPi) {
            await this.setServoPosition(this.pins.servoTilt, this.cameraPosition.tilt);
        }
        return `Camera tilted down to ${this.cameraPosition.tilt}°`;
    }

    async cameraLeft() {
        this.cameraPosition.pan = Math.min(180, this.cameraPosition.pan + 15);
        if (this.isRaspberryPi) {
            await this.setServoPosition(this.pins.servoPan, this.cameraPosition.pan);
        }
        return `Camera panned left to ${this.cameraPosition.pan}°`;
    }

    async cameraRight() {
        this.cameraPosition.pan = Math.max(0, this.cameraPosition.pan - 15);
        if (this.isRaspberryPi) {
            await this.setServoPosition(this.pins.servoPan, this.cameraPosition.pan);
        }
        return `Camera panned right to ${this.cameraPosition.pan}°`;
    }

    async cameraCenter() {
        this.cameraPosition = { pan: 90, tilt: 90 };
        if (this.isRaspberryPi) {
            await this.setServoPosition(this.pins.servoPan, 90);
            await this.setServoPosition(this.pins.servoTilt, 90);
        }
        return 'Camera centered';
    }

    async detectColor(color) {
        if (this.isRaspberryPi) {
            // This would integrate with OpenCV for actual color detection
            return await this.executeOpenCVCommand('detect_color', { color });
        } else {
            // Simulation: randomly return true/false
            return Math.random() > 0.5;
        }
    }

    async trackObject() {
        if (this.isRaspberryPi) {
            // Start object tracking using OpenCV
            return await this.executeOpenCVCommand('track_object');
        }
        return 'Object tracking started (simulated)';
    }

    // LED Commands
    async ledOn() {
        if (this.isRaspberryPi) {
            await this.setLED(true);
        }
        return 'LED turned on';
    }

    async ledOff() {
        if (this.isRaspberryPi) {
            await this.setLED(false);
        }
        return 'LED turned off';
    }

    async ledColor(color) {
        if (this.isRaspberryPi) {
            await this.setLEDColor(color);
        }
        return `LED color set to ${color}`;
    }

    async ledBlink(times) {
        for (let i = 0; i < times; i++) {
            await this.ledOn();
            await this.delay(200);
            await this.ledOff();
            await this.delay(200);
        }
        return `LED blinked ${times} times`;
    }

    // Hardware Interface Methods
    async executeMotorCommand(speeds) {
        return new Promise((resolve, reject) => {
            if (!this.isRaspberryPi) {
                resolve(`Motors set to speeds: [${speeds.join(', ')}] (simulated)`);
                return;
            }

            // Use I2C to communicate with motor driver
            const command = `python3 -c "
import smbus
import time
bus = smbus.SMBus(1)
# Motor driver I2C commands would go here
print('Motors controlled')
"`;
            
            exec(command, (error, stdout, stderr) => {
                if (error) {
                    reject(error);
                } else {
                    resolve(stdout.trim());
                }
            });
        });
    }

    async setServoPosition(pin, angle) {
        return new Promise((resolve, reject) => {
            if (!this.isRaspberryPi) {
                resolve(`Servo on pin ${pin} set to ${angle}° (simulated)`);
                return;
            }

            // Use pigpio or similar library for servo control
            const command = `python3 -c "
import RPi.GPIO as GPIO
import time
GPIO.setmode(GPIO.BCM)
GPIO.setup(${pin}, GPIO.OUT)
servo = GPIO.PWM(${pin}, 50)
servo.start(0)
duty = 2 + (${angle} / 18)
servo.ChangeDutyCycle(duty)
time.sleep(0.5)
servo.stop()
GPIO.cleanup()
print('Servo positioned')
"`;
            
            exec(command, (error, stdout, stderr) => {
                if (error) {
                    reject(error);
                } else {
                    resolve(stdout.trim());
                }
            });
        });
    }

    async setLED(state) {
        return new Promise((resolve, reject) => {
            if (!this.isRaspberryPi) {
                resolve(`LED ${state ? 'on' : 'off'} (simulated)`);
                return;
            }

            const command = `python3 -c "
import RPi.GPIO as GPIO
GPIO.setmode(GPIO.BCM)
GPIO.setup(${this.pins.ledPin}, GPIO.OUT)
GPIO.output(${this.pins.ledPin}, ${state ? 'GPIO.HIGH' : 'GPIO.LOW'})
print('LED controlled')
"`;
            
            exec(command, (error, stdout, stderr) => {
                if (error) {
                    reject(error);
                } else {
                    resolve(stdout.trim());
                }
            });
        });
    }

    async setLEDColor(color) {
        // This would control RGB LEDs if available
        return new Promise((resolve) => {
            resolve(`LED color set to ${color} (simulated)`);
        });
    }

    async executeOpenCVCommand(command, parameters = {}) {
        return new Promise((resolve, reject) => {
            if (!this.isRaspberryPi) {
                resolve(`OpenCV ${command} executed (simulated)`);
                return;
            }

            // Execute OpenCV Python script
            const scriptPath = path.join(__dirname, 'opencv_commands.py');
            const pythonCommand = `python3 ${scriptPath} ${command} '${JSON.stringify(parameters)}'`;
            
            exec(pythonCommand, (error, stdout, stderr) => {
                if (error) {
                    reject(error);
                } else {
                    try {
                        const result = JSON.parse(stdout.trim());
                        resolve(result);
                    } catch (e) {
                        resolve(stdout.trim());
                    }
                }
            });
        });
    }

    // Sensor Reading Methods
    async getSensorData() {
        if (this.isRaspberryPi) {
            // Read actual sensors
            await Promise.all([
                this.readUltrasonic(),
                this.readLineFollower(),
                this.readBattery()
            ]);
        }
        
        return this.sensorData;
    }

    async readUltrasonic() {
        if (this.isRaspberryPi) {
            try {
                const distance = await this.measureUltrasonicDistance();
                this.sensorData.ultrasonic = distance;
            } catch (error) {
                console.error('Failed to read ultrasonic sensor:', error);
            }
        } else {
            // Simulate ultrasonic reading
            this.sensorData.ultrasonic = Math.floor(Math.random() * 200) + 5;
        }
    }

    async readLineFollower() {
        if (this.isRaspberryPi) {
            try {
                const sensors = await this.readLineFollowerSensors();
                this.sensorData.lineFollower = sensors;
            } catch (error) {
                console.error('Failed to read line follower:', error);
            }
        } else {
            // Simulate line follower readings
            this.sensorData.lineFollower = [
                Math.random() > 0.7,
                Math.random() > 0.7,
                Math.random() > 0.7,
                Math.random() > 0.7
            ];
        }
    }

    async readBattery() {
        if (this.isRaspberryPi) {
            try {
                const level = await this.readBatteryLevel();
                this.sensorData.battery = level;
            } catch (error) {
                console.error('Failed to read battery level:', error);
            }
        } else {
            // Simulate battery level
            this.sensorData.battery = Math.floor(Math.random() * 30) + 70;
        }
    }

    async measureUltrasonicDistance() {
        return new Promise((resolve, reject) => {
            const command = `python3 -c "
import RPi.GPIO as GPIO
import time
GPIO.setmode(GPIO.BCM)
GPIO.setup(${this.pins.ultrasonicTrig}, GPIO.OUT)
GPIO.setup(${this.pins.ultrasonicEcho}, GPIO.IN)

GPIO.output(${this.pins.ultrasonicTrig}, True)
time.sleep(0.00001)
GPIO.output(${this.pins.ultrasonicTrig}, False)

start_time = time.time()
stop_time = time.time()

while GPIO.input(${this.pins.ultrasonicEcho}) == 0:
    start_time = time.time()

while GPIO.input(${this.pins.ultrasonicEcho}) == 1:
    stop_time = time.time()

time_elapsed = stop_time - start_time
distance = (time_elapsed * 34300) / 2

GPIO.cleanup()
print(int(distance))
"`;
            
            exec(command, (error, stdout, stderr) => {
                if (error) {
                    reject(error);
                } else {
                    resolve(parseInt(stdout.trim()));
                }
            });
        });
    }

    async readLineFollowerSensors() {
        return new Promise((resolve, reject) => {
            const command = `python3 -c "
import smbus
import time
bus = smbus.SMBus(1)
# Read line follower I2C data
# This is a placeholder - actual implementation depends on sensor
sensors = [False, False, False, False]
print(sensors)
"`;
            
            exec(command, (error, stdout, stderr) => {
                if (error) {
                    reject(error);
                } else {
                    try {
                        const result = JSON.parse(stdout.trim().replace(/True/g, 'true').replace(/False/g, 'false'));
                        resolve(result);
                    } catch (e) {
                        resolve([false, false, false, false]);
                    }
                }
            });
        });
    }

    async readBatteryLevel() {
        return new Promise((resolve, reject) => {
            if (fs.existsSync(this.pins.batteryADC)) {
                fs.readFile(this.pins.batteryADC, 'utf8', (err, data) => {
                    if (err) {
                        reject(err);
                    } else {
                        // Convert ADC reading to percentage (this is hardware specific)
                        const voltage = parseInt(data.trim()) / 1000;
                        const percentage = Math.min(100, Math.max(0, (voltage - 6.0) / 2.4 * 100));
                        resolve(Math.floor(percentage));
                    }
                });
            } else {
                resolve(85); // Default battery level
            }
        });
    }

    startSensorMonitoring() {
        // Update sensor data every 2 seconds
        setInterval(async () => {
            try {
                await this.readUltrasonic();
                await this.readLineFollower();
                await this.readBattery();
            } catch (error) {
                console.error('Error updating sensors:', error);
            }
        }, 2000);
    }

    startSimulation() {
        const mode = this.isTestMode ? 'Testing' : 'Simulation';
        console.log(`📱 Starting TurboPi ${mode.toLowerCase()} mode on ${this.platform}...`);
        
        // Initialize simulation state
        this.simulationState = {
            position: { x: 0, y: 0, angle: 0 },
            moving: false,
            movementType: 'stopped',
            obstacles: [
                { x: 50, y: 30, size: 10 },
                { x: -30, y: 40, size: 8 },
                { x: 20, y: -50, size: 12 }
            ],
            lineTrack: this.generateLineTrack(),
            batteryDrain: 0.1 // Battery drain per movement command
        };
        
        // More realistic sensor simulation
        this.sensorUpdateInterval = setInterval(() => {
            this.updateSimulatedSensors();
        }, this.isTestMode ? 1000 : 2000); // Faster updates in test mode
        
        // Log simulation status
        if (this.isTestMode) {
            console.log('🧪 Test mode features:');
            console.log('  • Predictable sensor patterns');
            console.log('  • Faster response times');
            console.log('  • Deterministic behavior');
            console.log('  • Enhanced logging');
        }
    }

    generateLineTrack() {
        // Generate a simple line track pattern for line follower simulation
        const track = [];
        for (let i = 0; i < 100; i++) {
            const x = i * 2;
            const y = Math.sin(i * 0.1) * 20; // Sinusoidal track
            track.push({ x, y });
        }
        return track;
    }

    updateSimulatedSensors() {
        const pos = this.simulationState.position;
        
        // Simulate ultrasonic sensor with realistic behavior
        let minDistance = 200;
        this.simulationState.obstacles.forEach(obstacle => {
            const dx = obstacle.x - pos.x;
            const dy = obstacle.y - pos.y;
            const distance = Math.sqrt(dx * dx + dy * dy) - obstacle.size;
            minDistance = Math.min(minDistance, Math.max(5, distance));
        });
        
        // Add some noise to make it realistic (less in test mode)
        const noise = this.isTestMode ? 0.5 : 2;
        this.sensorData.ultrasonic = Math.floor(minDistance + (Math.random() - 0.5) * noise);
        
        // Simulate line follower based on position relative to track
        const nearestTrackPoint = this.findNearestTrackPoint(pos);
        const trackDistance = Math.sqrt(
            Math.pow(nearestTrackPoint.x - pos.x, 2) + 
            Math.pow(nearestTrackPoint.y - pos.y, 2)
        );
        
        // Line detected if within 5 units of track
        const onTrack = trackDistance < 5;
        if (this.isTestMode) {
            // Predictable pattern in test mode
            this.sensorData.lineFollower = [
                onTrack && pos.x % 20 < 5,   // Left sensor
                onTrack && pos.x % 20 < 10,  // Center-left
                onTrack && pos.x % 20 < 15,  // Center-right
                onTrack && pos.x % 20 < 20   // Right sensor
            ];
        } else {
            // More random behavior in simulation
            this.sensorData.lineFollower = [
                onTrack && Math.random() > 0.7,
                onTrack && Math.random() > 0.6,
                onTrack && Math.random() > 0.6,
                onTrack && Math.random() > 0.7
            ];
        }
        
        // Simulate battery drain during movement
        if (this.simulationState.moving) {
            this.sensorData.battery = Math.max(0, 
                this.sensorData.battery - this.simulationState.batteryDrain
            );
        } else if (this.sensorData.battery < 100) {
            // Slight recovery when not moving
            this.sensorData.battery = Math.min(100, this.sensorData.battery + 0.05);
        }
        
        // Update camera status based on position
        this.sensorData.camera = this.isTestMode ? 
            `Test Mode (${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})` : 
            'Simulated';
    }

    findNearestTrackPoint(position) {
        let nearest = this.simulationState.lineTrack[0];
        let minDistance = Infinity;
        
        this.simulationState.lineTrack.forEach(point => {
            const distance = Math.sqrt(
                Math.pow(point.x - position.x, 2) + 
                Math.pow(point.y - position.y, 2)
            );
            if (distance < minDistance) {
                minDistance = distance;
                nearest = point;
            }
        });
        
        return nearest;
    }

    updateSimulatedPosition(direction, distance = 5) {
        const pos = this.simulationState.position;
        
        switch (direction) {
            case 'forward':
                pos.x += Math.cos(pos.angle) * distance;
                pos.y += Math.sin(pos.angle) * distance;
                break;
            case 'backward':
                pos.x -= Math.cos(pos.angle) * distance;
                pos.y -= Math.sin(pos.angle) * distance;
                break;
            case 'left':
                pos.x += Math.cos(pos.angle - Math.PI/2) * distance;
                pos.y += Math.sin(pos.angle - Math.PI/2) * distance;
                break;
            case 'right':
                pos.x += Math.cos(pos.angle + Math.PI/2) * distance;
                pos.y += Math.sin(pos.angle + Math.PI/2) * distance;
                break;
            case 'rotate_left':
                pos.angle -= Math.PI / 12; // 15 degrees
                break;
            case 'rotate_right':
                pos.angle += Math.PI / 12; // 15 degrees
                break;
        }
        
        if (this.isTestMode) {
            console.log(`🎯 Robot position: (${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${(pos.angle * 180 / Math.PI).toFixed(1)}°)`);
        }
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = TurboPiController;