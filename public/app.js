// TurboPi Scratch Web Application
class TurboPiApp {
    constructor() {
        this.socket = null;
        this.workspace = null;
        this.isRunning = false;
        this.isConnected = false;
        
        this.initializeSocket();
        this.initializeInternationalization();
        this.initializeBlockly();
        this.initializeEventListeners();
        this.startSensorUpdates();
    }

    initializeInternationalization() {
        // Set up language change listener
        window.addEventListener('languageChanged', (event) => {
            this.updateToolbox();
            this.updateConsoleMessages();
        });

        // Set up language selector
        const languageSelect = document.getElementById('languageSelect');
        if (languageSelect) {
            languageSelect.addEventListener('change', async (event) => {
                await window.i18n.switchLanguage(event.target.value);
            });
        }
    }

    createToolboxXml() {
        const toolboxXml = `
        <xml xmlns="https://developers.google.com/blockly/xml" id="toolbox">
            <category name="${window.t('blocks.categories.motion', '🎯 Motion')}" colour="#4C97FF">
                <block type="turbopi_move_forward"></block>
                <block type="turbopi_move_backward"></block>
                <block type="turbopi_move_left"></block>
                <block type="turbopi_move_right"></block>
                <block type="turbopi_rotate_left"></block>
                <block type="turbopi_rotate_right"></block>
                <block type="turbopi_stop"></block>
                <block type="turbopi_set_speed"></block>
                <block type="turbopi_move_distance"></block>
            </category>
            
            <category name="${window.t('blocks.categories.camera', '📷 Camera')}" colour="#FF6680">
                <block type="turbopi_camera_up"></block>
                <block type="turbopi_camera_down"></block>
                <block type="turbopi_camera_left"></block>
                <block type="turbopi_camera_right"></block>
                <block type="turbopi_camera_center"></block>
                <block type="turbopi_detect_color"></block>
                <block type="turbopi_track_object"></block>
            </category>
            
            <category name="${window.t('blocks.categories.sensors', '🔍 Sensors')}" colour="#FF9500">
                <block type="turbopi_read_ultrasonic"></block>
                <block type="turbopi_read_line_follower"></block>
                <block type="turbopi_detect_obstacle"></block>
                <block type="turbopi_read_battery"></block>
            </category>
            
            <category name="${window.t('blocks.categories.leds', '💡 LEDs')}" colour="#FFBF00">
                <block type="turbopi_led_on"></block>
                <block type="turbopi_led_off"></block>
                <block type="turbopi_led_color"></block>
                <block type="turbopi_led_blink"></block>
            </category>
            
            <category name="${window.t('blocks.categories.control', '⏱️ Control')}" colour="#5CB85C">
                <block type="controls_if"></block>
                <block type="controls_repeat_ext"></block>
                <block type="controls_whileUntil"></block>
                <block type="turbopi_wait"></block>
            </category>
            
            <category name="${window.t('blocks.categories.logic', '🔢 Logic & Math')}" colour="#5C68A6">
                <block type="logic_compare"></block>
                <block type="logic_operation"></block>
                <block type="logic_boolean"></block>
                <block type="math_number"></block>
                <block type="math_arithmetic"></block>
            </category>
            
            <category name="${window.t('blocks.categories.variables', '📝 Variables')}" colour="#FF6680" custom="VARIABLE"></category>
        </xml>`;

        return Blockly.utils.xml.textToDom(toolboxXml);
    }

    updateToolbox() {
        if (!this.workspace) return;

        try {
            // Create new toolbox with updated translations
            const newToolbox = this.createToolboxXml();
            
            // Update the workspace toolbox
            this.workspace.updateToolbox(newToolbox);
            
            console.log('Toolbox updated with new translations');
        } catch (error) {
            console.warn('Could not update toolbox translations:', error);
        }
    }

    updateConsoleMessages() {
        // Update existing console messages if needed
        const consoleDiv = document.getElementById('console');
        const readyMessage = consoleDiv.querySelector('.console-line[data-i18n="console.ready"]');
        if (readyMessage) {
            readyMessage.textContent = window.t('console.ready');
        }
    }

    initializeSocket() {
        this.socket = io();
        
        this.socket.on('connect', () => {
            this.isConnected = true;
            this.updateConnectionStatus();
            this.addConsoleMessage('Connected to TurboPi robot', 'success');
        });

        this.socket.on('disconnect', () => {
            this.isConnected = false;
            this.updateConnectionStatus();
            this.addConsoleMessage('Disconnected from robot', 'error');
        });

        this.socket.on('execution_result', (data) => {
            if (data.success) {
                this.addConsoleMessage(`Command executed: ${data.result}`, 'success');
            } else {
                this.addConsoleMessage(`Error: ${data.error}`, 'error');
            }
        });

        this.socket.on('command_result', (data) => {
            if (data.success) {
                this.addConsoleMessage(`Robot response: ${data.result}`, 'info');
            } else {
                this.addConsoleMessage(`Command failed: ${data.error}`, 'error');
            }
        });

        this.socket.on('sensor_data', (data) => {
            this.updateSensorDisplay(data);
        });
    }

    initializeBlockly() {
        console.log('Initializing Blockly...');
        
        // Check if Blockly is available
        if (typeof Blockly === 'undefined') {
            console.error('Blockly library not loaded!');
            return;
        }
        
        // Check if the blocklyDiv exists
        const blocklyDiv = document.getElementById('blocklyDiv');
        if (!blocklyDiv) {
            console.error('blocklyDiv element not found!');
            return;
        }
        
        // Check if the toolbox exists
        const toolbox = document.getElementById('toolbox');
        if (!toolbox) {
            console.error('toolbox element not found!');
            return;
        }
        
        console.log('All elements found, injecting Blockly...');
        
        try {
            // Use the dynamically created toolbox with translations
            const dynamicToolbox = this.createToolboxXml();
            this.workspace = Blockly.inject('blocklyDiv', {
                toolbox: dynamicToolbox,
            grid: {
                spacing: 20,
                length: 3,
                colour: '#ccc',
                snap: true
            },
            zoom: {
                controls: true,
                wheel: true,
                startScale: 1.0,
                maxScale: 3,
                minScale: 0.3,
                scaleSpeed: 1.2
            },
            trashcan: true,
            scrollbars: true,
            horizontalLayout: false,
            toolboxPosition: 'start',
            theme: Blockly.Themes.Classic
        });
        
        console.log('Blockly workspace created successfully!');
        console.log('Workspace:', this.workspace);
        
        } catch (error) {
            console.error('Error initializing Blockly:', error);
            return;
        }
        
        // Don't automatically update with translations to avoid conflicts
        // Translation will be handled when language is changed

        // Add some example blocks
        const xml = `
        <xml xmlns="https://developers.google.com/blockly/xml">
            <block type="turbopi_move_forward" x="70" y="70">
                <next>
                    <block type="turbopi_wait">
                        <value name="TIME">
                            <block type="math_number">
                                <field name="NUM">1</field>
                            </block>
                        </value>
                        <next>
                            <block type="turbopi_rotate_left">
                                <next>
                                    <block type="turbopi_wait">
                                        <value name="TIME">
                                            <block type="math_number">
                                                <field name="NUM">0.5</field>
                                            </block>
                                        </value>
                                        <next>
                                            <block type="turbopi_stop"></block>
                                        </next>
                                    </block>
                                </next>
                            </block>
                        </next>
                    </block>
                </next>
            </block>
        </xml>
        `;
        Blockly.Xml.domToWorkspace(Blockly.utils.xml.textToDom(xml), this.workspace);

        // Initialize TurboPi code generators after workspace is ready
        if (typeof initializeTurboPiGenerators === 'function') {
            initializeTurboPiGenerators();
        }
    }

    initializeEventListeners() {
        document.getElementById('runBtn').addEventListener('click', () => this.runCode());
        document.getElementById('stopBtn').addEventListener('click', () => this.stopCode());
        document.getElementById('clearBtn').addEventListener('click', () => this.clearWorkspace());
        document.getElementById('saveBtn').addEventListener('click', () => this.saveProject());
        document.getElementById('loadBtn').addEventListener('click', () => this.loadProject());
    }

    async runCode() {
        if (this.isRunning) {
            this.addConsoleMessage(window.t('console.alreadyRunning', 'Code is already running'), 'error');
            return;
        }

        if (!this.isConnected) {
            this.addConsoleMessage(window.t('console.notConnected', 'Not connected to robot'), 'error');
            return;
        }

        this.isRunning = true;
        document.getElementById('runBtn').disabled = true;
        document.getElementById('stopBtn').disabled = false;

        try {
            // Generate JavaScript code from blocks
            const code = Blockly.JavaScript.workspaceToCode(this.workspace);
            
            if (!code.trim()) {
                this.addConsoleMessage(window.t('console.noBlocks', 'No blocks to execute'), 'error');
                this.stopCode();
                return;
            }

            this.addConsoleMessage(window.t('console.executing', 'Executing robot program...'), 'info');
            
            // Create execution context
            const executionContext = {
                executeRobotCommand: async (command, parameters = {}) => {
                    return new Promise((resolve, reject) => {
                        this.socket.emit('robot_command', { command, parameters });
                        
                        const timeout = setTimeout(() => {
                            reject(new Error('Command timeout'));
                        }, 10000);
                        
                        const handleResult = (data) => {
                            clearTimeout(timeout);
                            this.socket.off('command_result', handleResult);
                            if (data.success) {
                                resolve(data.result);
                            } else {
                                reject(new Error(data.error));
                            }
                        };
                        
                        this.socket.on('command_result', handleResult);
                    });
                },
                
                readSensor: async (sensor, parameters = {}) => {
                    return new Promise((resolve, reject) => {
                        this.socket.emit('get_sensor_data', { sensor, parameters });
                        
                        const timeout = setTimeout(() => {
                            reject(new Error('Sensor read timeout'));
                        }, 5000);
                        
                        const handleData = (data) => {
                            clearTimeout(timeout);
                            this.socket.off('sensor_data', handleData);
                            if (data.error) {
                                reject(new Error(data.error));
                            } else {
                                resolve(data[sensor] || data);
                            }
                        };
                        
                        this.socket.on('sensor_data', handleData);
                    });
                }
            };

            // Execute the generated code
            const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;
            const executableCode = `
                const { executeRobotCommand, readSensor } = this;
                ${code}
            `;
            
            const asyncFunc = new AsyncFunction(executableCode);
            await asyncFunc.call(executionContext);
            
            this.addConsoleMessage(window.t('console.completed', 'Program completed successfully'), 'success');
            
        } catch (error) {
            this.addConsoleMessage(`Execution error: ${error.message}`, 'error');
        } finally {
            this.stopCode();
        }
    }

    stopCode() {
        this.isRunning = false;
        document.getElementById('runBtn').disabled = false;
        document.getElementById('stopBtn').disabled = true;
        
        // Send stop command to robot
        if (this.isConnected) {
            this.socket.emit('robot_command', { command: 'stop' });
        }
        
        this.addConsoleMessage(window.t('console.stopped', 'Program stopped'), 'info');
    }

    clearWorkspace() {
        if (confirm(window.t('workspace.clearConfirm', 'Are you sure you want to clear all blocks?'))) {
            this.workspace.clear();
            this.addConsoleMessage(window.t('console.cleared', 'Workspace cleared'), 'info');
        }
    }

    saveProject() {
        this.showFileBrowser('save');
    }

    loadProject() {
        this.showFileBrowser('load');
    }

    showFileBrowser(mode) {
        const modal = document.getElementById('fileBrowserModal');
        const modalTitle = document.getElementById('modalTitle');
        const saveMode = document.getElementById('saveMode');
        const modalAction = document.getElementById('modalAction');
        const programNameInput = document.getElementById('programName');

        // Configure modal for save or load mode
        if (mode === 'save') {
            modalTitle.textContent = window.t('fileBrowser.saveTitle', 'Save Program');
            saveMode.style.display = 'block';
            modalAction.textContent = window.t('fileBrowser.save', 'Save');
            modalAction.onclick = () => this.handleSave();
            programNameInput.value = `Program_${new Date().toISOString().slice(0, 19).replace(/[:.]/g, '-')}`;
        } else {
            modalTitle.textContent = window.t('fileBrowser.loadTitle', 'Load Program');
            saveMode.style.display = 'none';
            modalAction.textContent = window.t('fileBrowser.load', 'Load');
            modalAction.onclick = () => this.handleLoad();
        }

        this.currentMode = mode;
        this.selectedFile = null;
        
        // Load and display saved programs
        this.loadSavedPrograms();
        
        // Show modal
        modal.style.display = 'block';
        
        // Set up close handlers
        document.getElementById('modalClose').onclick = () => this.closeFileBrowser();
        document.getElementById('modalCancel').onclick = () => this.closeFileBrowser();
        
        // Close modal when clicking outside (but not when dragging)
        let mouseDownOnModal = false;
        
        modal.onmousedown = (event) => {
            mouseDownOnModal = (event.target === modal);
        };
        
        modal.onmouseup = (event) => {
            if (event.target === modal && mouseDownOnModal) {
                this.closeFileBrowser();
            }
            mouseDownOnModal = false;
        };
    }

    closeFileBrowser() {
        document.getElementById('fileBrowserModal').style.display = 'none';
    }

    async loadSavedPrograms() {
        try {
            const response = await fetch('/api/saves');
            const programs = await response.json();
            
            const fileList = document.getElementById('fileList');
            fileList.innerHTML = '';
            
            if (programs.length === 0) {
                fileList.innerHTML = `<div class="no-files">${window.t('fileBrowser.noFiles', 'No saved programs found')}</div>`;
            } else {
                programs.forEach(program => {
                    const fileItem = document.createElement('div');
                    fileItem.className = 'file-item';
                    fileItem.innerHTML = `
                        <div class="file-info">
                            <div class="file-name">${program.name}</div>
                            <div class="file-date">${new Date(program.created).toLocaleString()}</div>
                        </div>
                        <div class="file-actions">
                            <button class="file-action-btn delete-btn" onclick="app.deleteProgram('${program.filename}')">${window.t('fileBrowser.delete', 'Delete')}</button>
                        </div>
                    `;
                    
                    fileItem.onclick = (e) => {
                        if (!e.target.classList.contains('delete-btn')) {
                            this.selectFile(fileItem, program);
                        }
                    };
                    
                    fileList.appendChild(fileItem);
                });
            }
        } catch (error) {
            console.error('Error loading saved programs:', error);
            this.addConsoleMessage('Failed to load saved programs', 'error');
        }
    }

    selectFile(fileItem, program) {
        // Remove previous selection
        document.querySelectorAll('.file-item').forEach(item => {
            item.classList.remove('selected');
        });
        
        // Select current item
        fileItem.classList.add('selected');
        this.selectedFile = program;
    }

    async handleSave() {
        const programName = document.getElementById('programName').value.trim();
        
        if (!programName) {
            alert(window.t('fileBrowser.nameRequired', 'Please enter a program name'));
            return;
        }
        
        try {
            const xml = Blockly.Xml.workspaceToDom(this.workspace);
            const xmlText = Blockly.Xml.domToPrettyText(xml);
            
            const response = await fetch('/api/saves', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: programName,
                    content: xmlText
                })
            });
            
            if (response.ok) {
                this.addConsoleMessage(window.t('fileBrowser.saveSuccess', 'Program saved successfully'), 'success');
                this.closeFileBrowser();
            } else {
                const error = await response.json();
                this.addConsoleMessage(`Save failed: ${error.error}`, 'error');
            }
        } catch (error) {
            console.error('Error saving program:', error);
            this.addConsoleMessage('Failed to save program', 'error');
        }
    }

    async handleLoad() {
        if (!this.selectedFile) {
            alert(window.t('fileBrowser.selectFile', 'Please select a file to load'));
            return;
        }
        
        try {
            const response = await fetch(`/api/saves/${this.selectedFile.filename}`);
            const data = await response.json();
            
            if (response.ok) {
                const xml = Blockly.utils.xml.textToDom(data.content);
                this.workspace.clear();
                Blockly.Xml.domToWorkspace(xml, this.workspace);
                this.addConsoleMessage(window.t('fileBrowser.loadSuccess', 'Program loaded successfully'), 'success');
                this.closeFileBrowser();
            } else {
                this.addConsoleMessage(`Load failed: ${data.error}`, 'error');
            }
        } catch (error) {
            console.error('Error loading program:', error);
            this.addConsoleMessage('Failed to load program', 'error');
        }
    }

    async deleteProgram(filename) {
        if (!confirm(window.t('fileBrowser.confirmDelete', 'Are you sure you want to delete this program?'))) {
            return;
        }
        
        try {
            const response = await fetch(`/api/saves/${filename}`, {
                method: 'DELETE'
            });
            
            if (response.ok) {
                this.addConsoleMessage(window.t('fileBrowser.deleteSuccess', 'Program deleted successfully'), 'success');
                this.loadSavedPrograms(); // Refresh the list
            } else {
                const error = await response.json();
                this.addConsoleMessage(`Delete failed: ${error.error}`, 'error');
            }
        } catch (error) {
            console.error('Error deleting program:', error);
            this.addConsoleMessage('Failed to delete program', 'error');
        }
    }

    updateConnectionStatus() {
        const statusIndicator = document.getElementById('statusIndicator');
        const statusText = document.getElementById('statusText');
        
        if (this.isConnected) {
            statusIndicator.className = 'status-indicator connected';
            statusText.textContent = window.t('header.connected', 'Connected');
        } else {
            statusIndicator.className = 'status-indicator disconnected';
            statusText.textContent = window.t('header.disconnected', 'Disconnected');
        }
    }

    updateSensorDisplay(data) {
        if (data.ultrasonic !== undefined) {
            document.getElementById('ultrasonic').textContent = `${data.ultrasonic} cm`;
        }
        
        if (data.lineFollower) {
            for (let i = 0; i < 4; i++) {
                const sensor = document.getElementById(`line${i}`);
                if (sensor) {
                    sensor.className = data.lineFollower[i] ? 'line-sensor active' : 'line-sensor';
                    sensor.textContent = data.lineFollower[i] ? '●' : '◯';
                }
            }
        }
        
        if (data.battery !== undefined) {
            document.getElementById('battery').textContent = `${data.battery}%`;
        }
        
        if (data.camera !== undefined) {
            document.getElementById('camera').textContent = data.camera;
        }
        
        if (data.motors !== undefined) {
            document.getElementById('motors').textContent = data.motors;
        }
    }

    addConsoleMessage(message, type = 'info') {
        const console = document.getElementById('console');
        const line = document.createElement('div');
        line.className = `console-line ${type}`;
        line.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
        
        console.appendChild(line);
        console.scrollTop = console.scrollHeight;
        
        // Keep only last 100 messages
        while (console.children.length > 100) {
            console.removeChild(console.firstChild);
        }
    }

    startSensorUpdates() {
        // Request sensor data every 2 seconds
        setInterval(() => {
            if (this.isConnected && !this.isRunning) {
                this.socket.emit('get_sensor_data');
            }
        }, 2000);
    }
}

// Register service worker
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then((registration) => {
                console.log('ServiceWorker registration successful with scope: ', registration.scope);
            })
            .catch((error) => {
                console.log('ServiceWorker registration failed: ', error);
            });
    });
}

// Initialize the application when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.turboPiApp = new TurboPiApp();
    window.app = window.turboPiApp; // Global reference for modal buttons
});