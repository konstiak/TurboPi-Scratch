#!/usr/bin/env python3
"""
TurboPi Controller - Pure Python Implementation
A complete Python implementation of TurboPi robot control, replacing the Node.js subprocess calls.
"""

import os
import sys
import json
import time
import asyncio
import threading
import platform
from pathlib import Path
import math
import random

# Hardware imports (only available on Raspberry Pi)
try:
    import RPi.GPIO as GPIO
    from smbus2 import SMBus, i2c_msg
    from rpi_ws281x import PixelStrip, Color as PixelColor
    HAS_HARDWARE = True
except ImportError:
    HAS_HARDWARE = False

# Computer Vision imports
try:
    import cv2
    import numpy as np
    HAS_OPENCV = True
except ImportError:
    HAS_OPENCV = False


class TurboPiController:
    """TurboPi Robot Controller - HiWonder SDK Integration"""

    # Hardware constants from HiWonder SDK
    I2C_BUS = 1
    I2C_ADDR = 0x7A  # Main board address
    SONAR_ADDR = 0x77  # Ultrasonic sensor address
    LINE_FOLLOWER_ADDR = 0x78  # Line follower sensor address

    # Register addresses
    ADC_BAT_ADDR = 0
    SERVO_ADDR = 21
    MOTOR_ADDR = 31
    SERVO_ADDR_CMD = 40

    # RGB LED setup
    RGB_COUNT = 2
    RGB_PIN = 12
    RGB_FREQ_HZ = 800000
    RGB_DMA = 10
    RGB_BRIGHTNESS = 120
    RGB_CHANNEL = 0
    RGB_INVERT = False

    def __init__(self):
        self.platform = self.detect_platform()
        self.is_raspberry_pi = self.platform == 'raspberry-pi' and HAS_HARDWARE
        self.is_test_mode = os.environ.get('NODE_ENV') == 'test' or os.environ.get('TURBOPI_TEST_MODE') == 'true'

        # Hardware state tracking
        self.motor_speed = [0, 0, 0, 0]  # Individual motor speeds
        self.servo_angle = [90, 90, 90, 90, 90, 90]  # 6 servos default positions
        self.servo_pulse = [1500, 1500, 1500, 1500, 1500, 1500]  # Servo pulses

        # Robot state
        self.default_speed = 50  # Default speed (0-100)
        self.camera_position = {'pan': 90, 'tilt': 90}  # Center position
        self.sensor_data = {
            'ultrasonic': 25,
            'lineFollower': [False, False, False, False],
            'battery': 87,
            'camera': 'Ready',
            'motors': 'Stopped'
        }
        
        # Hardware initialization
        if self.is_raspberry_pi:
            try:
                # Initialize GPIO
                GPIO.setwarnings(False)
                GPIO.setmode(GPIO.BOARD)

                # Initialize RGB LED strip
                self.rgb_strip = PixelStrip(
                    self.RGB_COUNT, self.RGB_PIN, self.RGB_FREQ_HZ,
                    self.RGB_DMA, self.RGB_INVERT, self.RGB_BRIGHTNESS, self.RGB_CHANNEL
                )
                self.rgb_strip.begin()

                # Turn off all LEDs initially
                for i in range(self.RGB_COUNT):
                    self.rgb_strip.setPixelColor(i, PixelColor(0, 0, 0))
                self.rgb_strip.show()

                # Initialize buzzer pin
                GPIO.setup(31, GPIO.OUT)
                GPIO.output(31, 0)  # Turn off buzzer

                print("✅ Hardware initialized successfully")
            except Exception as e:
                print(f"⚠️  Hardware initialization error: {e}")
        else:
            self.rgb_strip = None
            print("🔧 Running in simulation mode (no hardware access)")
        
        # Initialize controller
        self.initialize_controller()

    # HiWonder SDK Hardware Control Methods

    def set_motor(self, index, speed):
        """Set individual motor speed using HiWonder SDK"""
        if not self.is_raspberry_pi:
            return speed

        try:
            if index < 1 or index > 4:
                raise AttributeError(f"Invalid motor num: {index}")

            # Motor direction correction from HiWonder SDK
            if index == 2 or index == 4:
                speed = speed
            else:
                speed = -speed

            # Limit speed range
            speed = 100 if speed > 100 else speed
            speed = -100 if speed < -100 else speed

            reg = self.MOTOR_ADDR + (index - 1)

            with SMBus(self.I2C_BUS) as bus:
                msg = i2c_msg.write(self.I2C_ADDR, [reg, speed.to_bytes(1, 'little', signed=True)[0]])
                bus.i2c_rdwr(msg)
                self.motor_speed[index - 1] = speed

            return self.motor_speed[index - 1]
        except Exception as e:
            print(f"Motor {index} control error: {e}")
            return 0

    def set_servo_pulse(self, servo_id, pulse=1500, use_time=1000):
        """Set servo position using HiWonder SDK"""
        if not self.is_raspberry_pi:
            return pulse

        try:
            if servo_id < 1 or servo_id > 6:
                raise AttributeError(f"Invalid Servo ID: {servo_id}")

            index = servo_id - 1
            pulse = 500 if pulse < 500 else pulse
            pulse = 2500 if pulse > 2500 else pulse
            use_time = 0 if use_time < 0 else use_time
            use_time = 30000 if use_time > 30000 else use_time

            buf = [self.SERVO_ADDR_CMD, 1] + list(use_time.to_bytes(2, 'little')) + [servo_id] + list(pulse.to_bytes(2, 'little'))

            with SMBus(self.I2C_BUS) as bus:
                msg = i2c_msg.write(self.I2C_ADDR, buf)
                bus.i2c_rdwr(msg)
                self.servo_pulse[index] = pulse
                self.servo_angle[index] = int((pulse - 500) * 0.09)

            return self.servo_pulse[index]
        except Exception as e:
            print(f"Servo {servo_id} control error: {e}")
            return pulse

    def get_battery_voltage(self):
        """Read battery voltage using HiWonder SDK"""
        if not self.is_raspberry_pi:
            return 8000  # Simulated voltage in mV

        try:
            with SMBus(self.I2C_BUS) as bus:
                msg = i2c_msg.write(self.I2C_ADDR, [self.ADC_BAT_ADDR])
                bus.i2c_rdwr(msg)
                read = i2c_msg.read(self.I2C_ADDR, 2)
                bus.i2c_rdwr(read)
                ret = int.from_bytes(bytes(list(read)), 'little')
                return ret
        except Exception as e:
            print(f"Battery reading error: {e}")
            return 0

    def get_ultrasonic_distance(self):
        """Read ultrasonic sensor distance using HiWonder SDK"""
        if not self.is_raspberry_pi:
            return self.sensor_data['ultrasonic']

        try:
            with SMBus(self.I2C_BUS) as bus:
                msg = i2c_msg.write(self.SONAR_ADDR, [0])
                bus.i2c_rdwr(msg)
                read = i2c_msg.read(self.SONAR_ADDR, 2)
                bus.i2c_rdwr(read)
                dist = int.from_bytes(bytes(list(read)), byteorder='little', signed=False)
                if dist > 5000:
                    dist = 5000
                return dist
        except Exception as e:
            print(f"Ultrasonic sensor error: {e}")
            return 999

    def get_line_follower_data(self):
        """Read line follower sensor data using HiWonder SDK"""
        if not self.is_raspberry_pi:
            return self.sensor_data['lineFollower']

        try:
            with SMBus(self.I2C_BUS) as bus:
                value = bus.read_byte_data(self.LINE_FOLLOWER_ADDR, 0x01)
                # Convert to boolean array: True = black line detected
                return [True if value & v > 0 else False for v in [0x01, 0x02, 0x04, 0x08]]
        except Exception as e:
            print(f"Line follower sensor error: {e}")
            return [False, False, False, False]

    def set_buzzer(self, state):
        """Control buzzer using HiWonder SDK"""
        if not self.is_raspberry_pi:
            return

        try:
            GPIO.setup(31, GPIO.OUT)
            GPIO.output(31, state)
        except Exception as e:
            print(f"Buzzer control error: {e}")

    def set_rgb_led(self, index, r, g, b):
        """Set RGB LED color using HiWonder SDK"""
        if not self.is_raspberry_pi or not self.rgb_strip:
            return

        try:
            if 0 <= index < self.RGB_COUNT:
                self.rgb_strip.setPixelColor(index, PixelColor(r, g, b))
                self.rgb_strip.show()
        except Exception as e:
            print(f"RGB LED control error: {e}")

    def set_ultrasonic_rgb(self, index, r, g, b):
        """Set ultrasonic sensor RGB LEDs using HiWonder SDK"""
        if not self.is_raspberry_pi:
            return

        try:
            if index != 0 and index != 1:
                return

            start_reg = 3 if index == 0 else 6
            with SMBus(self.I2C_BUS) as bus:
                bus.write_byte_data(self.SONAR_ADDR, start_reg, r)
                bus.write_byte_data(self.SONAR_ADDR, start_reg + 1, g)
                bus.write_byte_data(self.SONAR_ADDR, start_reg + 2, b)
        except Exception as e:
            print(f"Ultrasonic RGB control error: {e}")

    def detect_platform(self):
        """Detect the current platform"""
        current_platform = platform.system().lower()
        
        if current_platform == 'linux':
            try:
                with open('/proc/cpuinfo', 'r') as f:
                    cpuinfo = f.read()
                    if 'Raspberry Pi' in cpuinfo or 'BCM' in cpuinfo:
                        return 'raspberry-pi'
                return 'linux'
            except FileNotFoundError:
                return 'linux'
        
        return current_platform
    
    def initialize_controller(self):
        """Initialize the TurboPi controller"""
        print(f"🤖 TurboPi Controller initialized on {self.platform}")
        
        if self.is_raspberry_pi:
            print("🔧 Hardware mode: Initializing GPIO and sensors...")
            self.initialize_gpio()
            self.start_sensor_monitoring()
        else:
            mode = 'testing' if self.is_test_mode else 'simulation'
            print(f"🧪 {mode.capitalize()} mode: Using mock hardware interface")
            self.start_simulation()
    
    def initialize_gpio(self):
        """Initialize GPIO pins for TurboPi hardware"""
        try:
            if not self.is_raspberry_pi:
                return
                
            print("Initializing GPIO for TurboPi robot...")
            GPIO.setmode(GPIO.BCM)
            GPIO.setwarnings(False)
            
            # Set up ultrasonic sensor pins
            GPIO.setup(self.pins['ultrasonic_trig'], GPIO.OUT)
            GPIO.setup(self.pins['ultrasonic_echo'], GPIO.IN)
            
            # Set up servo pins
            GPIO.setup(self.pins['servo_pan'], GPIO.OUT)
            GPIO.setup(self.pins['servo_tilt'], GPIO.OUT)
            
            # Set up LED pin
            GPIO.setup(self.pins['led_pin'], GPIO.OUT)
            
            # Initialize I2C for motor control
            try:
                self.motor_bus = smbus.SMBus(1)
            except Exception as e:
                print(f"Warning: Could not initialize I2C bus: {e}")
                self.motor_bus = None
            
            print("✅ GPIO initialization completed")
            
        except Exception as e:
            print(f"❌ Failed to initialize GPIO: {e}")
    
    async def execute_command(self, command, parameters=None):
        """Execute a single robot command"""
        if parameters is None:
            parameters = {}
            
        print(f"Executing command: {command}", parameters)
        
        try:
            command_map = {
                'move_forward': self.move_forward,
                'move_backward': self.move_backward,
                'move_left': self.move_left,
                'move_right': self.move_right,
                'rotate_left': self.rotate_left,
                'rotate_right': self.rotate_right,
                'stop': self.stop,
                'set_speed': lambda: self.set_speed(parameters.get('speed', 50)),
                'move_distance': lambda: self.move_distance(
                    parameters.get('direction', 'forward'),
                    parameters.get('distance', 10)
                ),
                'camera_up': self.camera_up,
                'camera_down': self.camera_down,
                'camera_left': self.camera_left,
                'camera_right': self.camera_right,
                'camera_center': self.camera_center,
                'detect_color': lambda: self.detect_color(parameters.get('color', 'red')),
                'track_object': self.track_object,
                'led_on': self.led_on,
                'led_off': self.led_off,
                'led_color': lambda: self.led_color(parameters.get('color', 'white')),
                'led_blink': lambda: self.led_blink(parameters.get('times', 3))
            }
            
            if command in command_map:
                return await command_map[command]()
            else:
                raise ValueError(f"Unknown command: {command}")
                
        except Exception as e:
            print(f"Error executing {command}: {e}")
            raise
    
    async def execute_block_sequence(self, blocks):
        """Execute a sequence of blocks"""
        print(f"Executing block sequence: {blocks}")
        
        for block in blocks:
            try:
                await self.execute_command(block.get('type'), block.get('parameters', {}))
                
                # Small delay between commands
                await asyncio.sleep(0.1)
                
            except Exception as e:
                print(f"Error in block sequence at {block.get('type')}: {e}")
                raise
        
        return 'Block sequence completed'
    
    # Movement Commands
    async def move_forward(self):
        """Move robot forward using HiWonder mecanum wheels"""
        if self.is_raspberry_pi:
            # Mecanum forward: all wheels same direction
            for i in range(1, 5):
                self.set_motor(i, self.default_speed)
        else:
            self.update_simulated_position('forward')
            if hasattr(self, 'simulation_state'):
                self.simulation_state['moving'] = True
                self.simulation_state['movement_type'] = 'forward'

        self.sensor_data['motors'] = 'Moving Forward'
        return 'Moving forward'
    
    async def move_backward(self):
        """Move robot backward using HiWonder mecanum wheels"""
        if self.is_raspberry_pi:
            # Mecanum backward: all wheels opposite direction
            for i in range(1, 5):
                self.set_motor(i, -self.default_speed)
        else:
            self.update_simulated_position('backward')
            if hasattr(self, 'simulation_state'):
                self.simulation_state['moving'] = True
                self.simulation_state['movement_type'] = 'backward'

        self.sensor_data['motors'] = 'Moving Backward'
        return 'Moving backward'
    
    async def move_left(self):
        """Move robot left (strafe) using HiWonder mecanum wheels"""
        if self.is_raspberry_pi:
            # Mecanum left strafe pattern from HiWonder SDK
            self.set_motor(1, -self.default_speed)  # Motor 1: backward
            self.set_motor(2, self.default_speed)   # Motor 2: forward
            self.set_motor(3, self.default_speed)   # Motor 3: forward
            self.set_motor(4, -self.default_speed)  # Motor 4: backward
        else:
            self.update_simulated_position('left')
            if hasattr(self, 'simulation_state'):
                self.simulation_state['moving'] = True
                self.simulation_state['movement_type'] = 'left'

        self.sensor_data['motors'] = 'Moving Left'
        return 'Moving left'
    
    async def move_right(self):
        """Move robot right (strafe) using HiWonder mecanum wheels"""
        if self.is_raspberry_pi:
            # Mecanum right strafe pattern from HiWonder SDK
            self.set_motor(1, self.default_speed)   # Motor 1: forward
            self.set_motor(2, -self.default_speed)  # Motor 2: backward
            self.set_motor(3, -self.default_speed)  # Motor 3: backward
            self.set_motor(4, self.default_speed)   # Motor 4: forward
        else:
            self.update_simulated_position('right')
            if hasattr(self, 'simulation_state'):
                self.simulation_state['moving'] = True
                self.simulation_state['movement_type'] = 'right'

        self.sensor_data['motors'] = 'Moving Right'
        return 'Moving right'
    
    async def rotate_left(self):
        """Rotate robot left using HiWonder mecanum wheels"""
        if self.is_raspberry_pi:
            # Mecanum rotate left pattern
            self.set_motor(1, -self.default_speed)  # Motor 1: backward
            self.set_motor(2, self.default_speed)   # Motor 2: forward
            self.set_motor(3, -self.default_speed)  # Motor 3: backward
            self.set_motor(4, self.default_speed)   # Motor 4: forward
        else:
            self.update_simulated_position('rotate_left')
            if hasattr(self, 'simulation_state'):
                self.simulation_state['moving'] = True
                self.simulation_state['movement_type'] = 'rotate_left'

        self.sensor_data['motors'] = 'Rotating Left'
        return 'Rotating left'
    
    async def rotate_right(self):
        """Rotate robot right using HiWonder mecanum wheels"""
        if self.is_raspberry_pi:
            # Mecanum rotate right pattern
            self.set_motor(1, self.default_speed)   # Motor 1: forward
            self.set_motor(2, -self.default_speed)  # Motor 2: backward
            self.set_motor(3, self.default_speed)   # Motor 3: forward
            self.set_motor(4, -self.default_speed)  # Motor 4: backward
        else:
            self.update_simulated_position('rotate_right')
            if hasattr(self, 'simulation_state'):
                self.simulation_state['moving'] = True
                self.simulation_state['movement_type'] = 'rotate_right'

        self.sensor_data['motors'] = 'Rotating Right'
        return 'Rotating right'
    
    async def stop(self):
        """Stop robot movement using HiWonder SDK"""
        if self.is_raspberry_pi:
            # Stop all 4 mecanum motors
            for i in range(1, 5):
                self.set_motor(i, 0)
        else:
            if hasattr(self, 'simulation_state'):
                self.simulation_state['moving'] = False
                self.simulation_state['movement_type'] = 'stopped'

        self.sensor_data['motors'] = 'Stopped'
        return 'Stopped'
    
    async def set_speed(self, speed):
        """Set motor speed (0-100)"""
        self.default_speed = max(0, min(100, speed))
        return f"Speed set to {self.default_speed}%"
    
    async def move_distance(self, direction, distance):
        """Move robot a specific distance"""
        # Calculate time based on distance and current speed
        time_ms = (distance / self.motor_speed) * 1000  # Rough estimation
        
        # Execute movement command
        movement_commands = {
            'forward': self.move_forward,
            'backward': self.move_backward,
            'left': self.move_left,
            'right': self.move_right
        }
        
        if direction in movement_commands:
            await movement_commands[direction]()
            await asyncio.sleep(time_ms / 1000.0)
            await self.stop()
        else:
            raise ValueError(f"Invalid direction: {direction}")
        
        return f"Moved {direction} for {distance}cm"
    
    # Camera Commands
    async def camera_up(self):
        """Tilt camera up"""
        self.camera_position['tilt'] = min(180, self.camera_position['tilt'] + 15)
        if self.is_raspberry_pi:
            await self.set_servo_position(self.pins['servo_tilt'], self.camera_position['tilt'])
        return f"Camera tilted up to {self.camera_position['tilt']}°"
    
    async def camera_down(self):
        """Tilt camera down"""
        self.camera_position['tilt'] = max(0, self.camera_position['tilt'] - 15)
        if self.is_raspberry_pi:
            await self.set_servo_position(self.pins['servo_tilt'], self.camera_position['tilt'])
        return f"Camera tilted down to {self.camera_position['tilt']}°"
    
    async def camera_left(self):
        """Pan camera left"""
        self.camera_position['pan'] = min(180, self.camera_position['pan'] + 15)
        if self.is_raspberry_pi:
            await self.set_servo_position(self.pins['servo_pan'], self.camera_position['pan'])
        return f"Camera panned left to {self.camera_position['pan']}°"
    
    async def camera_right(self):
        """Pan camera right"""
        self.camera_position['pan'] = max(0, self.camera_position['pan'] - 15)
        if self.is_raspberry_pi:
            await self.set_servo_position(self.pins['servo_pan'], self.camera_position['pan'])
        return f"Camera panned right to {self.camera_position['pan']}°"
    
    async def camera_center(self):
        """Center camera position"""
        self.camera_position = {'pan': 90, 'tilt': 90}
        if self.is_raspberry_pi:
            await self.set_servo_position(self.pins['servo_pan'], 90)
            await self.set_servo_position(self.pins['servo_tilt'], 90)
        return 'Camera centered'
    
    async def detect_color(self, color):
        """Detect specific color using camera"""
        if self.is_raspberry_pi and HAS_OPENCV:
            return await self.execute_opencv_command('detect_color', {'color': color})
        else:
            # Simulation: randomly return true/false
            return random.random() > 0.5
    
    async def track_object(self):
        """Start object tracking"""
        if self.is_raspberry_pi and HAS_OPENCV:
            return await self.execute_opencv_command('track_object')
        return 'Object tracking started (simulated)'
    
    # LED Commands
    async def led_on(self):
        """Turn LED on"""
        if self.is_raspberry_pi:
            await self.set_led(True)
        return 'LED turned on'
    
    async def led_off(self):
        """Turn LED off"""
        if self.is_raspberry_pi:
            await self.set_led(False)
        return 'LED turned off'
    
    async def led_color(self, color):
        """Set LED color"""
        if self.is_raspberry_pi:
            await self.set_led_color(color)
        return f"LED color set to {color}"
    
    async def led_blink(self, times):
        """Blink LED specified number of times"""
        for _ in range(times):
            await self.led_on()
            await asyncio.sleep(0.2)
            await self.led_off()
            await asyncio.sleep(0.2)
        return f"LED blinked {times} times"
    
    # Hardware Interface Methods
    async def execute_motor_command(self, speeds):
        """Execute motor command with specified speeds"""
        if not self.is_raspberry_pi:
            return f"Motors set to speeds: [{', '.join(map(str, speeds))}] (simulated)"
        
        try:
            if self.motor_bus is None:
                return "Motor I2C bus not available"
            
            # Motor driver I2C commands would go here
            # This is hardware-specific and depends on the motor driver used
            print(f"Setting motor speeds: {speeds}")
            
            # Example I2C communication (adjust for your motor driver)
            # motor_driver_address = 0x60  # Common motor driver address
            # for i, speed in enumerate(speeds):
            #     self.motor_bus.write_byte_data(motor_driver_address, i, abs(speed))
            
            return "Motors controlled"
            
        except Exception as e:
            print(f"Error controlling motors: {e}")
            return f"Motor error: {e}"
    
    async def set_servo_position(self, pin, angle):
        """Set servo position"""
        if not self.is_raspberry_pi:
            return f"Servo on pin {pin} set to {angle}° (simulated)"
        
        try:
            # Set up PWM for servo control
            pwm = GPIO.PWM(pin, 50)  # 50Hz frequency
            pwm.start(0)
            
            # Convert angle to duty cycle (typical servo: 2-12% duty cycle for 0-180°)
            duty = 2 + (angle / 18)
            pwm.ChangeDutyCycle(duty)
            
            await asyncio.sleep(0.5)  # Allow time for servo to move
            pwm.stop()
            
            return f"Servo positioned to {angle}°"
            
        except Exception as e:
            print(f"Error controlling servo: {e}")
            return f"Servo error: {e}"
    
    async def set_led(self, state):
        """Set LED state"""
        if not self.is_raspberry_pi:
            return f"LED {'on' if state else 'off'} (simulated)"
        
        try:
            GPIO.output(self.pins['led_pin'], GPIO.HIGH if state else GPIO.LOW)
            return f"LED {'on' if state else 'off'}"
            
        except Exception as e:
            print(f"Error controlling LED: {e}")
            return f"LED error: {e}"
    
    async def set_led_color(self, color):
        """Set LED color (for RGB LEDs)"""
        # This would control RGB LEDs if available
        return f"LED color set to {color} (simulated)"
    
    async def execute_opencv_command(self, command, parameters=None):
        """Execute OpenCV command for computer vision"""
        if not HAS_OPENCV:
            return f"OpenCV {command} executed (simulated - OpenCV not available)"
        
        try:
            if command == 'detect_color':
                color = parameters.get('color', 'red')
                # Simplified color detection simulation
                return {'detected': random.random() > 0.5, 'color': color}
            elif command == 'track_object':
                return {'tracking': True, 'status': 'Object tracking started'}
            else:
                return f"Unknown OpenCV command: {command}"
                
        except Exception as e:
            print(f"Error in OpenCV command {command}: {e}")
            return f"OpenCV error: {e}"
    
    # Sensor Reading Methods
    async def get_sensor_data(self):
        """Get current sensor data"""
        if self.is_raspberry_pi:
            await asyncio.gather(
                self.read_ultrasonic(),
                self.read_line_follower(),
                self.read_battery()
            )
        
        return self.sensor_data
    
    async def read_ultrasonic(self):
        """Read ultrasonic sensor distance using HiWonder SDK"""
        distance = self.get_ultrasonic_distance()
        self.sensor_data['ultrasonic'] = distance
    
    async def read_line_follower(self):
        """Read line follower sensors using HiWonder SDK"""
        line_data = self.get_line_follower_data()
        self.sensor_data['lineFollower'] = line_data
    
    async def read_battery(self):
        """Read battery voltage using HiWonder SDK"""
        voltage_mv = self.get_battery_voltage()  # Returns voltage in millivolts
        voltage_v = voltage_mv / 1000.0  # Convert to volts

        # Convert to percentage (8.4V max, 6.0V min for 2S LiPo)
        percentage = max(0, min(100, int((voltage_v - 6.0) / 2.4 * 100)))

        self.sensor_data['battery'] = percentage
    
    async def measure_ultrasonic_distance(self):
        """Measure distance using ultrasonic sensor"""
        try:
            # Send trigger pulse
            GPIO.output(self.pins['ultrasonic_trig'], True)
            await asyncio.sleep(0.00001)
            GPIO.output(self.pins['ultrasonic_trig'], False)
            
            # Measure echo pulse duration
            start_time = time.time()
            stop_time = time.time()
            
            # Wait for echo start
            while GPIO.input(self.pins['ultrasonic_echo']) == 0:
                start_time = time.time()
            
            # Wait for echo end
            while GPIO.input(self.pins['ultrasonic_echo']) == 1:
                stop_time = time.time()
            
            # Calculate distance
            time_elapsed = stop_time - start_time
            distance = (time_elapsed * 34300) / 2  # Speed of sound = 343 m/s
            
            return int(max(5, min(200, distance)))  # Clamp to realistic range
            
        except Exception as e:
            print(f"Error measuring ultrasonic distance: {e}")
            return 25  # Default distance
    
    async def read_line_follower_sensors(self):
        """Read line follower sensor array"""
        try:
            # This would read from I2C line follower sensor
            # Implementation depends on specific sensor used
            return [False, False, False, False]  # Placeholder
            
        except Exception as e:
            print(f"Error reading line follower: {e}")
            return [False, False, False, False]
    
    async def read_battery_level(self):
        """Read battery voltage and convert to percentage"""
        try:
            if os.path.exists(self.pins['battery_adc']):
                with open(self.pins['battery_adc'], 'r') as f:
                    voltage_raw = int(f.read().strip())
                
                # Convert to voltage (this is hardware specific)
                voltage = voltage_raw / 1000.0
                
                # Convert to percentage (assuming 6V-8.4V range for LiPo)
                percentage = max(0, min(100, (voltage - 6.0) / 2.4 * 100))
                return int(percentage)
            else:
                return 85  # Default battery level
                
        except Exception as e:
            print(f"Error reading battery: {e}")
            return 85
    
    def start_sensor_monitoring(self):
        """Start background sensor monitoring"""
        def sensor_loop():
            while True:
                try:
                    # Use asyncio.run for each sensor update in the thread
                    asyncio.run(self.read_ultrasonic())
                    asyncio.run(self.read_line_follower())
                    asyncio.run(self.read_battery())
                    time.sleep(2)  # Update every 2 seconds
                except Exception as e:
                    print(f"Error in sensor monitoring: {e}")
                    time.sleep(5)  # Wait longer on error
        
        sensor_thread = threading.Thread(target=sensor_loop, daemon=True)
        sensor_thread.start()
    
    def start_simulation(self):
        """Start simulation mode"""
        mode = 'Testing' if self.is_test_mode else 'Simulation'
        print(f"📱 Starting TurboPi {mode.lower()} mode on {self.platform}...")
        
        # Initialize simulation state
        self.simulation_state = {
            'position': {'x': 0, 'y': 0, 'angle': 0},
            'moving': False,
            'movement_type': 'stopped',
            'obstacles': [
                {'x': 50, 'y': 30, 'size': 10},
                {'x': -30, 'y': 40, 'size': 8},
                {'x': 20, 'y': -50, 'size': 12}
            ],
            'line_track': self.generate_line_track(),
            'battery_drain': 0.1  # Battery drain per movement command
        }
        
        # Start sensor simulation
        def simulation_loop():
            while True:
                try:
                    self.update_simulated_sensors()
                    time.sleep(1 if self.is_test_mode else 2)
                except Exception as e:
                    print(f"Error in simulation: {e}")
                    time.sleep(5)
        
        simulation_thread = threading.Thread(target=simulation_loop, daemon=True)
        simulation_thread.start()
        
        if self.is_test_mode:
            print('🧪 Test mode features:')
            print('  • Predictable sensor patterns')
            print('  • Faster response times')
            print('  • Deterministic behavior')
            print('  • Enhanced logging')
    
    def generate_line_track(self):
        """Generate a simple line track pattern"""
        track = []
        for i in range(100):
            x = i * 2
            y = math.sin(i * 0.1) * 20  # Sinusoidal track
            track.append({'x': x, 'y': y})
        return track
    
    def update_simulated_sensors(self):
        """Update simulated sensor readings"""
        pos = self.simulation_state['position']
        
        # Simulate ultrasonic sensor
        min_distance = 200
        for obstacle in self.simulation_state['obstacles']:
            dx = obstacle['x'] - pos['x']
            dy = obstacle['y'] - pos['y']
            distance = math.sqrt(dx * dx + dy * dy) - obstacle['size']
            min_distance = min(min_distance, max(5, distance))
        
        # Add noise (less in test mode)
        noise = 0.5 if self.is_test_mode else 2
        self.sensor_data['ultrasonic'] = int(min_distance + (random.random() - 0.5) * noise)
        
        # Simulate line follower based on position
        nearest_track_point = self.find_nearest_track_point(pos)
        track_distance = math.sqrt(
            (nearest_track_point['x'] - pos['x']) ** 2 + 
            (nearest_track_point['y'] - pos['y']) ** 2
        )
        
        # Line detected if within 5 units of track
        on_track = track_distance < 5
        if self.is_test_mode:
            # Predictable pattern in test mode
            self.sensor_data['lineFollower'] = [
                on_track and pos['x'] % 20 < 5,
                on_track and pos['x'] % 20 < 10,
                on_track and pos['x'] % 20 < 15,
                on_track and pos['x'] % 20 < 20
            ]
        else:
            # More random behavior
            self.sensor_data['lineFollower'] = [
                on_track and random.random() > 0.7,
                on_track and random.random() > 0.6,
                on_track and random.random() > 0.6,
                on_track and random.random() > 0.7
            ]
        
        # Simulate battery drain
        if self.simulation_state['moving']:
            self.sensor_data['battery'] = max(0, 
                self.sensor_data['battery'] - self.simulation_state['battery_drain']
            )
        elif self.sensor_data['battery'] < 100:
            # Slight recovery when not moving
            self.sensor_data['battery'] = min(100, self.sensor_data['battery'] + 0.05)
        
        # Update camera status
        if self.is_test_mode:
            self.sensor_data['camera'] = f"Test Mode ({pos['x']:.1f}, {pos['y']:.1f})"
        else:
            self.sensor_data['camera'] = 'Simulated'
    
    def find_nearest_track_point(self, position):
        """Find the nearest point on the line track"""
        nearest = self.simulation_state['line_track'][0]
        min_distance = float('inf')
        
        for point in self.simulation_state['line_track']:
            distance = math.sqrt(
                (point['x'] - position['x']) ** 2 + 
                (point['y'] - position['y']) ** 2
            )
            if distance < min_distance:
                min_distance = distance
                nearest = point
        
        return nearest
    
    def update_simulated_position(self, direction, distance=5):
        """Update simulated robot position"""
        if not hasattr(self, 'simulation_state'):
            return
            
        pos = self.simulation_state['position']
        
        if direction == 'forward':
            pos['x'] += math.cos(pos['angle']) * distance
            pos['y'] += math.sin(pos['angle']) * distance
        elif direction == 'backward':
            pos['x'] -= math.cos(pos['angle']) * distance
            pos['y'] -= math.sin(pos['angle']) * distance
        elif direction == 'left':
            pos['x'] += math.cos(pos['angle'] - math.pi/2) * distance
            pos['y'] += math.sin(pos['angle'] - math.pi/2) * distance
        elif direction == 'right':
            pos['x'] += math.cos(pos['angle'] + math.pi/2) * distance
            pos['y'] += math.sin(pos['angle'] + math.pi/2) * distance
        elif direction == 'rotate_left':
            pos['angle'] -= math.pi / 12  # 15 degrees
        elif direction == 'rotate_right':
            pos['angle'] += math.pi / 12  # 15 degrees
        
        if self.is_test_mode:
            print(f"🎯 Robot position: ({pos['x']:.1f}, {pos['y']:.1f}, {pos['angle'] * 180 / math.pi:.1f}°)")


# Main execution for testing
if __name__ == '__main__':
    async def test_controller():
        """Test the TurboPi controller"""
        controller = TurboPiController()
        
        print("Testing basic movements...")
        await controller.move_forward()
        await asyncio.sleep(1)
        await controller.stop()
        
        print("Testing sensor data...")
        sensor_data = await controller.get_sensor_data()
        print(f"Sensor data: {sensor_data}")
        
        print("Testing camera control...")
        await controller.camera_up()
        await controller.camera_center()
        
        print("Test completed!")
    
    # Run test if script is executed directly
    asyncio.run(test_controller())