// TurboPi Blocks Internationalization Support
// Simplified translation system using mapping approach

// Translation mapping for all translatable blocks
const BLOCK_TRANSLATIONS = {
    // TurboPi Motion Blocks
    'turbopi_move_forward': {
        text: 'blocks.motion.moveForward',
        tooltip: 'blocks.tooltips.moveForward'
    },
    'turbopi_move_backward': {
        text: 'blocks.motion.moveBackward',
        tooltip: 'blocks.tooltips.moveBackward'
    },
    'turbopi_move_left': {
        text: 'blocks.motion.moveLeft',
        tooltip: 'blocks.tooltips.moveLeft'
    },
    'turbopi_move_right': {
        text: 'blocks.motion.moveRight',
        tooltip: 'blocks.tooltips.moveRight'
    },
    'turbopi_rotate_left': {
        text: 'blocks.motion.rotateLeft',
        tooltip: 'blocks.tooltips.rotateLeft'
    },
    'turbopi_rotate_right': {
        text: 'blocks.motion.rotateRight',
        tooltip: 'blocks.tooltips.rotateRight'
    },
    'turbopi_stop': {
        text: 'blocks.motion.stop',
        tooltip: 'blocks.tooltips.stop'
    },
    'turbopi_wait': {
        text: 'blocks.control.wait',
        tooltip: 'blocks.tooltips.wait'
    },
    
    // Note: Standard Blockly blocks removed to avoid message interpolation conflicts
};

// Helper function to get translations
function getTranslation(key, fallback) {
    if (window.t && typeof window.t === 'function') {
        return window.t(key, fallback);
    }
    return fallback || key;
}

// Function to apply translations to existing blocks
window.redefineBlocksWithTranslations = function() {
    console.log('Block translation redefinition is temporarily disabled to fix standard block errors');
    // Temporarily disabled to prevent standard block message interpolation errors
    // TODO: Re-enable with proper standard block handling
    return;
    
    // List of standard Blockly blocks that should not be overridden
    const standardBlocks = [
        'controls_repeat_ext', 'controls_if', 'controls_whileUntil', 
        'logic_boolean', 'logic_compare', 'logic_operation',
        'math_number', 'math_arithmetic'
    ];
    
    Object.entries(BLOCK_TRANSLATIONS).forEach(([blockType, config]) => {
        // Skip standard Blockly blocks to avoid message interpolation errors
        if (standardBlocks.includes(blockType)) {
            console.log(`Skipping i18n override for standard block: ${blockType}`);
            return;
        }
        
        const originalBlock = Blockly.Blocks[blockType];
        if (!originalBlock) return;

        // Store original init function
        const originalInit = originalBlock.init;
        
        // Override init with translation support
        Blockly.Blocks[blockType] = {
            init: function() {
                // Call original init first
                originalInit.call(this);
                
                // Apply translations
                applyTranslationsToBlock(this, config);
            }
        };
    });
};

// Helper function to apply translations to a specific block instance
function applyTranslationsToBlock(block, config) {
    // Update simple text field
    if (config.text) {
        const field = block.getField('TEXT') || block.inputList[0]?.fieldRow[0];
        if (field && field.setValue) {
            field.setValue(getTranslation(config.text, field.getValue()));
        }
    }
    
    // Update tooltip
    if (config.tooltip) {
        block.setTooltip(getTranslation(config.tooltip, block.tooltip));
    }
    
    // Update dropdown options
    if (config.dropdown) {
        Object.entries(config.dropdown).forEach(([fieldName, options]) => {
            const field = block.getField(fieldName);
            if (field && field.menuGenerator_) {
                const translatedOptions = options.map(([textKey, value]) => [
                    getTranslation(textKey, textKey),
                    value
                ]);
                field.menuGenerator_ = translatedOptions;
            }
        });
    }
    
    // Update field labels
    if (config.fields) {
        Object.entries(config.fields).forEach(([fieldName, translationKey]) => {
            const input = block.getInput(fieldName);
            if (input && input.fieldRow) {
                input.fieldRow.forEach(field => {
                    if (field.text_) {
                        field.text_ = getTranslation(translationKey, field.text_);
                    }
                });
            }
        });
    }
}

// Create new translatable blocks for complex cases
function createTranslatableBlocks() {
    // TurboPi Set Speed Block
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
        }
    };

    // TurboPi Move Distance Block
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
        }
    };
}

// Function to update workspace when language changes
function updateWorkspaceBlocks() {
    // Wait a bit for Blockly messages to load
    setTimeout(() => {
        window.redefineBlocksWithTranslations();
        createTranslatableBlocks();
        
        if (window.turboPiApp && window.turboPiApp.workspace) {
            // Save current workspace state
            const xml = Blockly.Xml.workspaceToDom(window.turboPiApp.workspace);
            
            // Update toolbox with new translations
            window.turboPiApp.updateToolbox();
            
            // Clear and restore workspace with new translations
            window.turboPiApp.workspace.clear();
            Blockly.Xml.domToWorkspace(xml, window.turboPiApp.workspace);
            
            console.log('✅ Workspace updated with new translations');
        }
    }, 200); // Wait for Blockly messages to load
}

// Listen for language changes
window.addEventListener('languageChanged', updateWorkspaceBlocks);

// Function to enable block translations manually
window.enableBlockTranslations = function() {
    if (window.redefineBlocksWithTranslations) {
        window.redefineBlocksWithTranslations();
        createTranslatableBlocks();
        
        // Update the toolbox if app is available
        if (window.turboPiApp && window.turboPiApp.updateToolbox) {
            setTimeout(() => {
                window.turboPiApp.updateToolbox();
            }, 100);
        }
    }
};

// Initialize translatable blocks on load
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        createTranslatableBlocks();
    }, 200);
});