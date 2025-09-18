#!/usr/bin/env python3
"""
OpenCV commands for TurboPi robot camera operations.
This script handles computer vision tasks like color detection and object tracking.
"""

import sys
import json
import cv2
import numpy as np
import time

class TurboPiVision:
    def __init__(self):
        self.camera = None
        self.tracking = False
        
        # Color ranges for detection (HSV)
        self.color_ranges = {
            'red': ([0, 50, 50], [10, 255, 255]),
            'green': ([40, 50, 50], [80, 255, 255]),
            'blue': ([100, 50, 50], [130, 255, 255]),
            'yellow': ([20, 50, 50], [40, 255, 255]),
            'any': ([0, 30, 30], [180, 255, 255])
        }
        
        try:
            self.camera = cv2.VideoCapture(0)
            self.camera.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
            self.camera.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
        except Exception as e:
            print(f"Failed to initialize camera: {e}", file=sys.stderr)

    def detect_color(self, color='any'):
        """Detect if specified color is present in the camera view."""
        try:
            if self.camera is None:
                return {"detected": False, "error": "Camera not available"}
            
            ret, frame = self.camera.read()
            if not ret:
                return {"detected": False, "error": "Failed to capture frame"}
            
            # Convert to HSV for better color detection
            hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
            
            # Get color range
            if color not in self.color_ranges:
                color = 'any'
            
            lower, upper = self.color_ranges[color]
            lower = np.array(lower)
            upper = np.array(upper)
            
            # Create mask and find contours
            mask = cv2.inRange(hsv, lower, upper)
            contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            # Check if significant color area is detected
            detected = False
            largest_area = 0
            
            for contour in contours:
                area = cv2.contourArea(contour)
                if area > 500:  # Minimum area threshold
                    detected = True
                    largest_area = max(largest_area, area)
            
            return {
                "detected": detected,
                "color": color,
                "area": largest_area,
                "confidence": min(largest_area / 10000, 1.0)
            }
            
        except Exception as e:
            return {"detected": False, "error": str(e)}

    def track_object(self):
        """Start basic object tracking using color detection."""
        try:
            if self.camera is None:
                return {"tracking": False, "error": "Camera not available"}
            
            ret, frame = self.camera.read()
            if not ret:
                return {"tracking": False, "error": "Failed to capture frame"}
            
            # Convert to HSV
            hsv = cv2.cvtColor(frame, cv2.COLOR_BGR2HSV)
            
            # Use a general color range for object detection
            lower = np.array([0, 30, 30])
            upper = np.array([180, 255, 255])
            
            mask = cv2.inRange(hsv, lower, upper)
            contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
            
            objects = []
            for contour in contours:
                area = cv2.contourArea(contour)
                if area > 1000:  # Filter small objects
                    x, y, w, h = cv2.boundingRect(contour)
                    center_x = x + w // 2
                    center_y = y + h // 2
                    
                    objects.append({
                        "x": center_x,
                        "y": center_y,
                        "width": w,
                        "height": h,
                        "area": area
                    })
            
            # Sort by area (largest first)
            objects.sort(key=lambda obj: obj["area"], reverse=True)
            
            return {
                "tracking": True,
                "objects_found": len(objects),
                "primary_object": objects[0] if objects else None,
                "all_objects": objects[:5]  # Return top 5 objects
            }
            
        except Exception as e:
            return {"tracking": False, "error": str(e)}

    def capture_frame(self):
        """Capture a single frame for analysis."""
        try:
            if self.camera is None:
                return {"success": False, "error": "Camera not available"}
            
            ret, frame = self.camera.read()
            if not ret:
                return {"success": False, "error": "Failed to capture frame"}
            
            # Save frame temporarily
            timestamp = int(time.time())
            filename = f"/tmp/turbopi_frame_{timestamp}.jpg"
            cv2.imwrite(filename, frame)
            
            return {
                "success": True,
                "filename": filename,
                "resolution": f"{frame.shape[1]}x{frame.shape[0]}",
                "timestamp": timestamp
            }
            
        except Exception as e:
            return {"success": False, "error": str(e)}

    def get_camera_info(self):
        """Get camera information and status."""
        try:
            if self.camera is None:
                return {"available": False, "error": "Camera not initialized"}
            
            width = int(self.camera.get(cv2.CAP_PROP_FRAME_WIDTH))
            height = int(self.camera.get(cv2.CAP_PROP_FRAME_HEIGHT))
            fps = int(self.camera.get(cv2.CAP_PROP_FPS))
            
            return {
                "available": True,
                "resolution": f"{width}x{height}",
                "fps": fps,
                "backend": self.camera.getBackendName()
            }
            
        except Exception as e:
            return {"available": False, "error": str(e)}

    def cleanup(self):
        """Release camera resources."""
        if self.camera is not None:
            self.camera.release()

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "No command specified"}))
        return
    
    command = sys.argv[1]
    parameters = {}
    
    if len(sys.argv) > 2:
        try:
            parameters = json.loads(sys.argv[2])
        except json.JSONDecodeError:
            print(json.dumps({"error": "Invalid parameters JSON"}))
            return
    
    vision = TurboPiVision()
    
    try:
        if command == "detect_color":
            color = parameters.get("color", "any")
            result = vision.detect_color(color)
            
        elif command == "track_object":
            result = vision.track_object()
            
        elif command == "capture_frame":
            result = vision.capture_frame()
            
        elif command == "camera_info":
            result = vision.get_camera_info()
            
        else:
            result = {"error": f"Unknown command: {command}"}
        
        print(json.dumps(result))
        
    except Exception as e:
        print(json.dumps({"error": str(e)}))
    
    finally:
        vision.cleanup()

if __name__ == "__main__":
    main()