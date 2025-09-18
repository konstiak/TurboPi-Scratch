#!/usr/bin/env python3
"""
TurboPi Scratch Web Application - Python Server
A Flask-based web server that serves the Scratch-like interface for controlling TurboPi robot.
This replaces the Node.js server and eliminates subprocess calls to Python.
"""

import os
import json
import time
import asyncio
import threading
from pathlib import Path
from flask import Flask, request, jsonify, send_from_directory, send_file
from flask_socketio import SocketIO, emit
from flask_cors import CORS

from turbopi_controller import TurboPiController

# Initialize Flask app
app = Flask(__name__, static_folder='public', static_url_path='')
app.config['SECRET_KEY'] = 'turbopi-scratch-secret-key'

# Enable CORS
CORS(app, origins="*")

# Initialize Socket.IO with CORS
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')

# Initialize TurboPi controller
turbopi = TurboPiController()

# Global variables
PORT = int(os.environ.get('PORT', 3000))
SAVES_DIR = Path(__file__).parent / 'public' / 'saves'

# Ensure saves directory exists
SAVES_DIR.mkdir(parents=True, exist_ok=True)

@app.route('/')
def index():
    """Serve the main HTML page."""
    return send_file('public/index.html')

@app.route('/blockly/<path:filename>')
def blockly_files(filename):
    """Serve Blockly library files."""
    return send_from_directory('node_modules/blockly', filename)

@app.route('/socketio-client/<path:filename>')
def socketio_files(filename):
    """Serve Socket.IO client library files."""
    return send_from_directory('node_modules/socket.io-client/dist', filename)

@app.route('/<path:filename>')
def static_files(filename):
    """Serve static files from public directory."""
    return send_from_directory('public', filename)

# File management API endpoints
@app.route('/api/saves', methods=['GET'])
def get_saves():
    """Get list of saved programs."""
    try:
        files = list(SAVES_DIR.glob('*.xml'))
        programs = []
        
        for file_path in files:
            stat = file_path.stat()
            programs.append({
                'name': file_path.stem,
                'filename': file_path.name,
                'created': time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime(stat.st_ctime))
            })
        
        # Sort by creation time (newest first)
        programs.sort(key=lambda x: x['created'], reverse=True)
        
        return jsonify(programs)
    
    except Exception as e:
        print(f"Error listing saves: {e}")
        return jsonify({'error': 'Failed to list saved programs'}), 500

@app.route('/api/saves', methods=['POST'])
def save_program():
    """Save a program."""
    try:
        data = request.get_json()
        
        if not data or 'name' not in data or 'content' not in data:
            return jsonify({'error': 'Name and content are required'}), 400
        
        name = data['name']
        content = data['content']
        
        if not name or not content:
            return jsonify({'error': 'Name and content cannot be empty'}), 400
        
        filename = f"{name}.xml"
        filepath = SAVES_DIR / filename
        
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
        
        return jsonify({'success': True, 'filename': filename})
    
    except Exception as e:
        print(f"Error saving program: {e}")
        return jsonify({'error': 'Failed to save program'}), 500

@app.route('/api/saves/<filename>', methods=['GET'])
def load_program(filename):
    """Load a specific program."""
    try:
        filepath = SAVES_DIR / filename
        
        if not filepath.exists():
            return jsonify({'error': 'Program not found'}), 404
        
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        
        return jsonify({'content': content})
    
    except Exception as e:
        print(f"Error loading program: {e}")
        return jsonify({'error': 'Failed to load program'}), 500

@app.route('/api/saves/<filename>', methods=['DELETE'])
def delete_program(filename):
    """Delete a specific program."""
    try:
        filepath = SAVES_DIR / filename
        
        if not filepath.exists():
            return jsonify({'error': 'Program not found'}), 404
        
        filepath.unlink()
        
        return jsonify({'success': True})
    
    except Exception as e:
        print(f"Error deleting program: {e}")
        return jsonify({'error': 'Failed to delete program'}), 500

# Socket.IO event handlers
@socketio.on('connect')
def handle_connect():
    """Handle client connection."""
    print(f'Client connected: {request.sid}')

@socketio.on('disconnect')
def handle_disconnect():
    """Handle client disconnection."""
    print(f'Client disconnected: {request.sid}')

@socketio.on('execute_blocks')
def handle_execute_blocks(data):
    """Execute a sequence of blocks."""
    try:
        blocks = data.get('blocks', [])
        print(f'Executing block sequence: {blocks}')
        
        result = asyncio.run(turbopi.execute_block_sequence(blocks))
        
        emit('execution_result', {'success': True, 'result': result})
        
    except Exception as e:
        print(f'Error executing blocks: {e}')
        emit('execution_result', {'success': False, 'error': str(e)})

@socketio.on('robot_command')
def handle_robot_command(data):
    """Execute a single robot command."""
    try:
        command = data.get('command')
        parameters = data.get('parameters', {})
        
        print(f'Executing command: {command} with parameters: {parameters}')
        
        result = asyncio.run(turbopi.execute_command(command, parameters))
        
        emit('command_result', {'success': True, 'result': result})
        
    except Exception as e:
        print(f'Error executing command: {e}')
        emit('command_result', {'success': False, 'error': str(e)})

@socketio.on('get_sensor_data')
def handle_get_sensor_data():
    """Get current sensor data."""
    try:
        sensor_data = asyncio.run(turbopi.get_sensor_data())
        emit('sensor_data', sensor_data)
        
    except Exception as e:
        print(f'Error getting sensor data: {e}')
        emit('sensor_data', {'error': str(e)})

def sensor_monitoring_thread():
    """Background thread for sensor monitoring."""
    while True:
        try:
            if hasattr(turbopi, 'is_raspberry_pi') and turbopi.is_raspberry_pi:
                # Update sensors on Raspberry Pi
                asyncio.run(turbopi.read_ultrasonic())
                asyncio.run(turbopi.read_line_follower())
                asyncio.run(turbopi.read_battery())
            
            time.sleep(2)  # Update every 2 seconds
            
        except Exception as e:
            print(f"Error in sensor monitoring: {e}")
            time.sleep(5)  # Wait longer on error

# Start sensor monitoring in background thread
if __name__ == '__main__':
    # Start sensor monitoring thread
    sensor_thread = threading.Thread(target=sensor_monitoring_thread, daemon=True)
    sensor_thread.start()
    
    print(f"🤖 TurboPi Scratch Web App starting on http://0.0.0.0:{PORT}")
    print("📱 Application accessible from any device on the network")
    print("🔧 Server mode: Python Flask with Socket.IO")
    
    # Run the Flask-SocketIO server
    socketio.run(
        app,
        host='0.0.0.0',
        port=PORT,
        debug=False,
        allow_unsafe_werkzeug=True
    )