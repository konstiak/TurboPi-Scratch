// TurboPi Robot Blocks for Blockly

// Helper functions
function getTranslation(key, fallback) {
    if (window.t) {
        return window.t(key, fallback);
    }
    return fallback || key;
}

function createMotionBlock(type, textKey, tooltipKey, color = '#4C97FF') {
    return {
        init: function() {
            this.appendDummyInput()
                .appendField(getTranslation(textKey, type.replace('turbopi_', '').replace('_', ' ')));
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour(color);
            this.setTooltip(getTranslation(tooltipKey, `Execute ${type} command`));
            this.setHelpUrl("");
            
            registerBlockForTranslation(this, {
                fields: [{ inputIndex: 0, fieldIndex: 0, textKey, fallback: type.replace('turbopi_', '').replace('_', ' ') }],
                tooltipKey,
                tooltipFallback: `Execute ${type} command`
            });
        }
    };
}

function createCameraBlock(type, text, tooltip, color = '#FF6680') {
    return {
        init: function() {
            this.appendDummyInput()
                .appendField(text);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour(color);
            this.setTooltip(tooltip);
            this.setHelpUrl("");
        }
    };
}

function createSensorBlock(type, text, tooltip, outputType = "Number", color = '#FF9500') {
    return {
        init: function() {
            this.appendDummyInput()
                .appendField(text);
            this.setOutput(true, outputType);
            this.setColour(color);
            this.setTooltip(tooltip);
            this.setHelpUrl("");
        }
    };
}

function createLEDBlock(type, text, tooltip, color = '#FFBF00') {
    return {
        init: function() {
            this.appendDummyInput()
                .appendField(text);
            this.setPreviousStatement(true, null);
            this.setNextStatement(true, null);
            this.setColour(color);
            this.setTooltip(tooltip);
            this.setHelpUrl("");
        }
    };
}

// Global registry for all blocks that need translation updates
window.blockTranslationRegistry = [];

// Helper function to register a block for translation updates
function registerBlockForTranslation(block, config) {
    if (!window.blockTranslationRegistry) {
        window.blockTranslationRegistry = [];
    }
    
    block.translationConfig = config;
    window.blockTranslationRegistry.push(block);
}

// Helper function to update all blocks when language changes
function updateAllBlockTranslations() {
    if (!window.blockTranslationRegistry) return;
    
    window.blockTranslationRegistry.forEach(block => {
        if (block.translationConfig && block.inputList) {
            const config = block.translationConfig;
            
            // Update each input field
            config.fields.forEach((fieldConfig, index) => {
                if (block.inputList[fieldConfig.inputIndex] && 
                    block.inputList[fieldConfig.inputIndex].fieldRow[fieldConfig.fieldIndex]) {
                    
                    const field = block.inputList[fieldConfig.inputIndex].fieldRow[fieldConfig.fieldIndex];
                    const newText = getTranslation(fieldConfig.textKey, fieldConfig.fallback);
                    
                    if (field.setText) {
                        field.setText(newText);
                    } else if (field.text_) {
                        field.text_ = newText;
                    }
                }
            });
            
            // Update dropdown options if present
            if (config.dropdowns) {
                config.dropdowns.forEach(dropdownConfig => {
                    const field = block.getField(dropdownConfig.fieldName);
                    if (field && field.menuGenerator_) {
                        const newOptions = dropdownConfig.options.map(opt => [
                            getTranslation(opt.textKey, opt.text),
                            opt.value
                        ]);
                        field.menuGenerator_ = newOptions;
                    }
                });
            }
            
            // Update tooltip
            if (config.tooltipKey) {
                block.setTooltip(getTranslation(config.tooltipKey, config.tooltipFallback));
            }
        }
    });
    
    // Force workspace refresh if available
    if (window.turboPiApp && window.turboPiApp.workspace) {
        window.turboPiApp.workspace.render();
    }
}

// Listen for language changes
window.addEventListener('languageChanged', updateAllBlockTranslations);

// Motion Blocks - Using helper functions to reduce duplication
Blockly.Blocks['turbopi_move_forward'] = createMotionBlock('turbopi_move_forward', 'blocks.motion.moveForward', 'blocks.tooltips.moveForward');
Blockly.Blocks['turbopi_move_backward'] = createMotionBlock('turbopi_move_backward', 'blocks.motion.moveBackward', 'blocks.tooltips.moveBackward');
Blockly.Blocks['turbopi_move_left'] = createMotionBlock('turbopi_move_left', 'blocks.motion.moveLeft', 'blocks.tooltips.moveLeft');
Blockly.Blocks['turbopi_move_right'] = createMotionBlock('turbopi_move_right', 'blocks.motion.moveRight', 'blocks.tooltips.moveRight');
Blockly.Blocks['turbopi_rotate_left'] = createMotionBlock('turbopi_rotate_left', 'blocks.motion.rotateLeft', 'blocks.tooltips.rotateLeft');
Blockly.Blocks['turbopi_rotate_right'] = createMotionBlock('turbopi_rotate_right', 'blocks.motion.rotateRight', 'blocks.tooltips.rotateRight');
Blockly.Blocks['turbopi_stop'] = createMotionBlock('turbopi_stop', 'blocks.motion.stop', 'blocks.tooltips.stop');

Blockly.Blocks['turbopi_set_speed'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.motion.setSpeed", "set speed to"));
    this.appendValueInput("SPEED")
        .setCheck("Number");
    this.appendDummyInput()
        .appendField(getTranslation("blocks.motion.percent", "%"));
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour('#4C97FF');
    this.setTooltip(getTranslation("blocks.tooltips.setSpeed", "Set robot movement speed (0-100%)"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [
            { inputIndex: 0, fieldIndex: 0, textKey: "blocks.motion.setSpeed", fallback: "set speed to" },
            { inputIndex: 2, fieldIndex: 0, textKey: "blocks.motion.percent", fallback: "%" }
        ],
        tooltipKey: "blocks.tooltips.setSpeed",
        tooltipFallback: "Set robot movement speed (0-100%)"
    });
  }
};

Blockly.Blocks['turbopi_move_distance'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.motion.move", "move"))
        .appendField(new Blockly.FieldDropdown([
            [getTranslation("blocks.motion.directions.forward", "forward"), "forward"], 
            [getTranslation("blocks.motion.directions.backward", "backward"), "backward"],
            [getTranslation("blocks.motion.directions.left", "left"), "left"],
            [getTranslation("blocks.motion.directions.right", "right"), "right"]
        ]), "DIRECTION");
    this.appendValueInput("DISTANCE")
        .setCheck("Number")
        .appendField(getTranslation("blocks.motion.for", "for"));
    this.appendDummyInput()
        .appendField(getTranslation("blocks.motion.cm", "cm"));
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour('#4C97FF');
    this.setTooltip(getTranslation("blocks.tooltips.moveDistance", "Move in specified direction for a specific distance"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [
            { inputIndex: 0, fieldIndex: 0, textKey: "blocks.motion.move", fallback: "move" },
            { inputIndex: 1, fieldIndex: 0, textKey: "blocks.motion.for", fallback: "for" },
            { inputIndex: 2, fieldIndex: 0, textKey: "blocks.motion.cm", fallback: "cm" }
        ],
        dropdowns: [
            {
                fieldName: "DIRECTION",
                options: [
                    { textKey: "blocks.motion.directions.forward", text: "forward", value: "forward" },
                    { textKey: "blocks.motion.directions.backward", text: "backward", value: "backward" },
                    { textKey: "blocks.motion.directions.left", text: "left", value: "left" },
                    { textKey: "blocks.motion.directions.right", text: "right", value: "right" }
                ]
            }
        ],
        tooltipKey: "blocks.tooltips.moveDistance",
        tooltipFallback: "Move in specified direction for a specific distance"
    });
  }
};

// Camera Blocks - Using translation system
Blockly.Blocks['turbopi_camera_up'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.camera.lookUp", "camera look up"));
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour('#FF6680');
    this.setTooltip(getTranslation("blocks.tooltips.cameraUp", "Tilt camera up"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [{ inputIndex: 0, fieldIndex: 0, textKey: "blocks.camera.lookUp", fallback: "camera look up" }],
        tooltipKey: "blocks.tooltips.cameraUp",
        tooltipFallback: "Tilt camera up"
    });
  }
};

Blockly.Blocks['turbopi_camera_down'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.camera.lookDown", "camera look down"));
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour('#FF6680');
    this.setTooltip(getTranslation("blocks.tooltips.cameraDown", "Tilt camera down"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [{ inputIndex: 0, fieldIndex: 0, textKey: "blocks.camera.lookDown", fallback: "camera look down" }],
        tooltipKey: "blocks.tooltips.cameraDown",
        tooltipFallback: "Tilt camera down"
    });
  }
};

Blockly.Blocks['turbopi_camera_left'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.camera.lookLeft", "camera look left"));
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour('#FF6680');
    this.setTooltip(getTranslation("blocks.tooltips.cameraLeft", "Pan camera left"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [{ inputIndex: 0, fieldIndex: 0, textKey: "blocks.camera.lookLeft", fallback: "camera look left" }],
        tooltipKey: "blocks.tooltips.cameraLeft",
        tooltipFallback: "Pan camera left"
    });
  }
};

Blockly.Blocks['turbopi_camera_right'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.camera.lookRight", "camera look right"));
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour('#FF6680');
    this.setTooltip(getTranslation("blocks.tooltips.cameraRight", "Pan camera right"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [{ inputIndex: 0, fieldIndex: 0, textKey: "blocks.camera.lookRight", fallback: "camera look right" }],
        tooltipKey: "blocks.tooltips.cameraRight",
        tooltipFallback: "Pan camera right"
    });
  }
};

Blockly.Blocks['turbopi_camera_center'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.camera.center", "camera center"));
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour('#FF6680');
    this.setTooltip(getTranslation("blocks.tooltips.cameraCenter", "Center camera position"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [{ inputIndex: 0, fieldIndex: 0, textKey: "blocks.camera.center", fallback: "camera center" }],
        tooltipKey: "blocks.tooltips.cameraCenter",
        tooltipFallback: "Center camera position"
    });
  }
};

Blockly.Blocks['turbopi_detect_color'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.camera.detectColor", "detect color"))
        .appendField(new Blockly.FieldDropdown([
            [getTranslation("blocks.camera.colors.red", "red"), "red"], 
            [getTranslation("blocks.camera.colors.green", "green"), "green"],
            [getTranslation("blocks.camera.colors.blue", "blue"), "blue"],
            [getTranslation("blocks.camera.colors.yellow", "yellow"), "yellow"],
            [getTranslation("blocks.camera.colors.any", "any"), "any"]
        ]), "COLOR");
    this.setOutput(true, "Boolean");
    this.setColour('#FF6680');
    this.setTooltip(getTranslation("blocks.tooltips.detectColor", "Detect if specified color is visible"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [{ inputIndex: 0, fieldIndex: 0, textKey: "blocks.camera.detectColor", fallback: "detect color" }],
        dropdowns: [{
            fieldName: "COLOR",
            options: [
                { textKey: "blocks.camera.colors.red", text: "red", value: "red" },
                { textKey: "blocks.camera.colors.green", text: "green", value: "green" },
                { textKey: "blocks.camera.colors.blue", text: "blue", value: "blue" },
                { textKey: "blocks.camera.colors.yellow", text: "yellow", value: "yellow" },
                { textKey: "blocks.camera.colors.any", text: "any", value: "any" }
            ]
        }],
        tooltipKey: "blocks.tooltips.detectColor",
        tooltipFallback: "Detect if specified color is visible"
    });
  }
};

Blockly.Blocks['turbopi_track_object'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.camera.trackObject", "track object"));
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour('#FF6680');
    this.setTooltip(getTranslation("blocks.tooltips.trackObject", "Start tracking detected objects"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [{ inputIndex: 0, fieldIndex: 0, textKey: "blocks.camera.trackObject", fallback: "track object" }],
        tooltipKey: "blocks.tooltips.trackObject",
        tooltipFallback: "Start tracking detected objects"
    });
  }
};

// Sensor Blocks - Using translation system
Blockly.Blocks['turbopi_read_ultrasonic'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.sensors.distance", "distance (cm)"));
    this.setOutput(true, "Number");
    this.setColour('#FF9500');
    this.setTooltip(getTranslation("blocks.tooltips.ultrasonic", "Read ultrasonic sensor distance in centimeters"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [{ inputIndex: 0, fieldIndex: 0, textKey: "blocks.sensors.distance", fallback: "distance (cm)" }],
        tooltipKey: "blocks.tooltips.ultrasonic",
        tooltipFallback: "Read ultrasonic sensor distance in centimeters"
    });
  }
};

Blockly.Blocks['turbopi_read_battery'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.sensors.batteryLevel", "battery level (%)"));
    this.setOutput(true, "Number");
    this.setColour('#FF9500');
    this.setTooltip(getTranslation("blocks.tooltips.batteryLevel", "Read battery level percentage"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [{ inputIndex: 0, fieldIndex: 0, textKey: "blocks.sensors.batteryLevel", fallback: "battery level (%)" }],
        tooltipKey: "blocks.tooltips.batteryLevel",
        tooltipFallback: "Read battery level percentage"
    });
  }
};

// Complex sensor blocks that need custom structure
Blockly.Blocks['turbopi_read_line_follower'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.sensors.lineSensor", "line sensor"))
        .appendField(new Blockly.FieldDropdown([
            [getTranslation("blocks.sensors.sensorPositions.left", "left"), "0"], 
            [getTranslation("blocks.sensors.sensorPositions.centerLeft", "center-left"), "1"],
            [getTranslation("blocks.sensors.sensorPositions.centerRight", "center-right"), "2"],
            [getTranslation("blocks.sensors.sensorPositions.right", "right"), "3"]
        ]), "SENSOR");
    this.setOutput(true, "Boolean");
    this.setColour('#FF9500');
    this.setTooltip(getTranslation("blocks.tooltips.lineFollower", "Read line follower sensor (true = line detected)"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [{ inputIndex: 0, fieldIndex: 0, textKey: "blocks.sensors.lineSensor", fallback: "line sensor" }],
        dropdowns: [{
            fieldName: "SENSOR",
            options: [
                { textKey: "blocks.sensors.sensorPositions.left", text: "left", value: "0" },
                { textKey: "blocks.sensors.sensorPositions.centerLeft", text: "center-left", value: "1" },
                { textKey: "blocks.sensors.sensorPositions.centerRight", text: "center-right", value: "2" },
                { textKey: "blocks.sensors.sensorPositions.right", text: "right", value: "3" }
            ]
        }],
        tooltipKey: "blocks.tooltips.lineFollower",
        tooltipFallback: "Read line follower sensor (true = line detected)"
    });
  }
};

Blockly.Blocks['turbopi_detect_obstacle'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.sensors.obstacleDetected", "obstacle detected within"));
    this.appendValueInput("DISTANCE")
        .setCheck("Number");
    this.appendDummyInput()
        .appendField(getTranslation("blocks.motion.cm", "cm"));
    this.setOutput(true, "Boolean");
    this.setColour('#FF9500');
    this.setTooltip(getTranslation("blocks.tooltips.obstacleDetected", "Check if obstacle is within specified distance"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [
            { inputIndex: 0, fieldIndex: 0, textKey: "blocks.sensors.obstacleDetected", fallback: "obstacle detected within" },
            { inputIndex: 2, fieldIndex: 0, textKey: "blocks.motion.cm", fallback: "cm" }
        ],
        tooltipKey: "blocks.tooltips.obstacleDetected",
        tooltipFallback: "Check if obstacle is within specified distance"
    });
  }
};

// LED Blocks - Using translation system
Blockly.Blocks['turbopi_led_on'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.leds.turnOn", "turn LED on"));
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour('#FFBF00');
    this.setTooltip(getTranslation("blocks.tooltips.ledOn", "Turn on robot LEDs"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [{ inputIndex: 0, fieldIndex: 0, textKey: "blocks.leds.turnOn", fallback: "turn LED on" }],
        tooltipKey: "blocks.tooltips.ledOn",
        tooltipFallback: "Turn on robot LEDs"
    });
  }
};

Blockly.Blocks['turbopi_led_off'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.leds.turnOff", "turn LED off"));
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour('#FFBF00');
    this.setTooltip(getTranslation("blocks.tooltips.ledOff", "Turn off robot LEDs"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [{ inputIndex: 0, fieldIndex: 0, textKey: "blocks.leds.turnOff", fallback: "turn LED off" }],
        tooltipKey: "blocks.tooltips.ledOff",
        tooltipFallback: "Turn off robot LEDs"
    });
  }
};

Blockly.Blocks['turbopi_led_color'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.leds.setColor", "set LED color to"))
        .appendField(new Blockly.FieldDropdown([
            [getTranslation("blocks.leds.colors.red", "red"), "red"], 
            [getTranslation("blocks.leds.colors.green", "green"), "green"],
            [getTranslation("blocks.leds.colors.blue", "blue"), "blue"],
            [getTranslation("blocks.leds.colors.yellow", "yellow"), "yellow"],
            [getTranslation("blocks.leds.colors.purple", "purple"), "purple"],
            [getTranslation("blocks.leds.colors.cyan", "cyan"), "cyan"],
            [getTranslation("blocks.leds.colors.white", "white"), "white"]
        ]), "COLOR");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour('#FFBF00');
    this.setTooltip(getTranslation("blocks.tooltips.ledColor", "Set LED color"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [{ inputIndex: 0, fieldIndex: 0, textKey: "blocks.leds.setColor", fallback: "set LED color to" }],
        dropdowns: [{
            fieldName: "COLOR",
            options: [
                { textKey: "blocks.leds.colors.red", text: "red", value: "red" },
                { textKey: "blocks.leds.colors.green", text: "green", value: "green" },
                { textKey: "blocks.leds.colors.blue", text: "blue", value: "blue" },
                { textKey: "blocks.leds.colors.yellow", text: "yellow", value: "yellow" },
                { textKey: "blocks.leds.colors.purple", text: "purple", value: "purple" },
                { textKey: "blocks.leds.colors.cyan", text: "cyan", value: "cyan" },
                { textKey: "blocks.leds.colors.white", text: "white", value: "white" }
            ]
        }],
        tooltipKey: "blocks.tooltips.ledColor",
        tooltipFallback: "Set LED color"
    });
  }
};

Blockly.Blocks['turbopi_led_blink'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.leds.blink", "blink LED"));
    this.appendValueInput("TIMES")
        .setCheck("Number");
    this.appendDummyInput()
        .appendField(getTranslation("blocks.leds.times", "times"));
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour('#FFBF00');
    this.setTooltip(getTranslation("blocks.tooltips.ledBlink", "Blink LED specified number of times"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [
            { inputIndex: 0, fieldIndex: 0, textKey: "blocks.leds.blink", fallback: "blink LED" },
            { inputIndex: 2, fieldIndex: 0, textKey: "blocks.leds.times", fallback: "times" }
        ],
        tooltipKey: "blocks.tooltips.ledBlink",
        tooltipFallback: "Blink LED specified number of times"
    });
  }
};

// Wait Block - Custom structure needed for value input
Blockly.Blocks['turbopi_wait'] = {
  init: function() {
    this.appendDummyInput()
        .appendField(getTranslation("blocks.control.wait", "wait"));
    this.appendValueInput("TIME")
        .setCheck("Number");
    this.appendDummyInput()
        .appendField(getTranslation("blocks.time.seconds", "seconds"));
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour('#5CB85C');
    this.setTooltip(getTranslation("blocks.tooltips.wait", "Wait for specified seconds"));
    this.setHelpUrl("");
    
    registerBlockForTranslation(this, {
        fields: [
            { inputIndex: 0, fieldIndex: 0, textKey: "blocks.control.wait", fallback: "wait" },
            { inputIndex: 2, fieldIndex: 0, textKey: "blocks.time.seconds", fallback: "seconds" }
        ],
        tooltipKey: "blocks.tooltips.wait",
        tooltipFallback: "Wait for specified seconds"
    });
  }
};

// JavaScript Code Generators
// Ensure JavaScript generator is ready before defining code generators
function initializeTurboPiGenerators() {
  console.log('Initializing TurboPi JavaScript generators...');

  if (!Blockly.JavaScript) {
    console.error('Blockly.JavaScript is not available!');
    return false;
  }

  Blockly.JavaScript['turbopi_move_forward'] = function(block) {
    console.log('Generating code for turbopi_move_forward');
    return 'await executeRobotCommand("move_forward");\n';
  };

  Blockly.JavaScript['turbopi_move_backward'] = function(block) {
    return 'await executeRobotCommand("move_backward");\n';
  };

  Blockly.JavaScript['turbopi_move_left'] = function(block) {
    return 'await executeRobotCommand("move_left");\n';
  };

  Blockly.JavaScript['turbopi_move_right'] = function(block) {
    return 'await executeRobotCommand("move_right");\n';
  };

  Blockly.JavaScript['turbopi_rotate_left'] = function(block) {
    return 'await executeRobotCommand("rotate_left");\n';
  };

  Blockly.JavaScript['turbopi_rotate_right'] = function(block) {
    return 'await executeRobotCommand("rotate_right");\n';
  };

  Blockly.JavaScript['turbopi_stop'] = function(block) {
    return 'await executeRobotCommand("stop");\n';
  };

  Blockly.JavaScript['turbopi_set_speed'] = function(block) {
    var value_speed = Blockly.JavaScript.valueToCode(block, 'SPEED', Blockly.JavaScript.ORDER_ATOMIC);
    return 'await executeRobotCommand("set_speed", {speed: ' + value_speed + '});\n';
  };

  Blockly.JavaScript['turbopi_move_distance'] = function(block) {
    var dropdown_direction = block.getFieldValue('DIRECTION');
    var value_distance = Blockly.JavaScript.valueToCode(block, 'DISTANCE', Blockly.JavaScript.ORDER_ATOMIC);
    return 'await executeRobotCommand("move_distance", {direction: "' + dropdown_direction + '", distance: ' + value_distance + '});\n';
  };

  Blockly.JavaScript['turbopi_camera_up'] = function(block) {
    return 'await executeRobotCommand("camera_up");\n';
  };

  Blockly.JavaScript['turbopi_camera_down'] = function(block) {
    return 'await executeRobotCommand("camera_down");\n';
  };

  Blockly.JavaScript['turbopi_camera_left'] = function(block) {
    return 'await executeRobotCommand("camera_left");\n';
  };

  Blockly.JavaScript['turbopi_camera_right'] = function(block) {
    return 'await executeRobotCommand("camera_right");\n';
  };

  Blockly.JavaScript['turbopi_camera_center'] = function(block) {
    return 'await executeRobotCommand("camera_center");\n';
  };

  Blockly.JavaScript['turbopi_detect_color'] = function(block) {
    var dropdown_color = block.getFieldValue('COLOR');
    var code = 'await readSensor("detect_color", {color: "' + dropdown_color + '"})';
    return [code, Blockly.JavaScript.ORDER_NONE];
  };

  Blockly.JavaScript['turbopi_track_object'] = function(block) {
    return 'await executeRobotCommand("track_object");\n';
  };

  Blockly.JavaScript['turbopi_read_ultrasonic'] = function(block) {
    var code = 'await readSensor("ultrasonic")';
    return [code, Blockly.JavaScript.ORDER_NONE];
  };

  Blockly.JavaScript['turbopi_read_line_follower'] = function(block) {
    var dropdown_sensor = block.getFieldValue('SENSOR');
    var code = 'await readSensor("line_follower", {sensor: ' + dropdown_sensor + '})';
    return [code, Blockly.JavaScript.ORDER_NONE];
  };

  Blockly.JavaScript['turbopi_detect_obstacle'] = function(block) {
    var value_distance = Blockly.JavaScript.valueToCode(block, 'DISTANCE', Blockly.JavaScript.ORDER_ATOMIC);
    var code = 'await readSensor("obstacle", {distance: ' + value_distance + '})';
    return [code, Blockly.JavaScript.ORDER_NONE];
  };

  Blockly.JavaScript['turbopi_read_battery'] = function(block) {
    var code = 'await readSensor("battery")';
    return [code, Blockly.JavaScript.ORDER_NONE];
  };

  Blockly.JavaScript['turbopi_led_on'] = function(block) {
    return 'await executeRobotCommand("led_on");\n';
  };

  Blockly.JavaScript['turbopi_led_off'] = function(block) {
    return 'await executeRobotCommand("led_off");\n';
  };

  Blockly.JavaScript['turbopi_led_color'] = function(block) {
    var dropdown_color = block.getFieldValue('COLOR');
    return 'await executeRobotCommand("led_color", {color: "' + dropdown_color + '"});\n';
  };

  Blockly.JavaScript['turbopi_led_blink'] = function(block) {
    var value_times = Blockly.JavaScript.valueToCode(block, 'TIMES', Blockly.JavaScript.ORDER_ATOMIC);
    return 'await executeRobotCommand("led_blink", {times: ' + value_times + '});\n';
  };

  Blockly.JavaScript['turbopi_wait'] = function(block) {
    var value_time = Blockly.JavaScript.valueToCode(block, 'TIME', Blockly.JavaScript.ORDER_ATOMIC);
    return 'await new Promise(resolve => setTimeout(resolve, ' + value_time + ' * 1000));\n';
  };

  console.log('All TurboPi JavaScript generators initialized successfully!');
  return true;
}

// Initialize generators when DOM is loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeTurboPiGenerators);
} else {
  // DOM already loaded
  initializeTurboPiGenerators();
}