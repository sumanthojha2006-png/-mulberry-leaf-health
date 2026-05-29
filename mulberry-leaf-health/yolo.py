# yolo.py
# Mock AI Edge Sensor Simulation Script
# Simulates a YOLOv8 computer vision model running on an edge camera above the rearing beds.
# Analyzes silkworm density, movement activity, and detects skin lesion/color anomalies.
# Sends the analyzed telemetry payload to the SilkTrace server in real-time.

import time
import random
import json
import urllib.request
import urllib.error

# API Endpoint Configuration
SERVER_URL = "http://localhost:5000/api/monitoring/telemetry"
STREAM_INTERVAL = 3.0  # seconds between frames

print("==========================================================")
print("   🌱 SilkTrace Edge AI CV Sensor Simulation Module 🌱   ")
print("==========================================================")
print("Loading YOLOv8 Segments Weights (yolov8n-sericulture.pt)...")
time.sleep(1.0)
print("Model initialized. Detecting classes: [larvae-healthy, grasserie-lesion, pebrine-spot, feed-leaves]")
print(f"Streaming analyzed telemetry to: {SERVER_URL}\n")

# State simulation profiles
print("Select simulation profile for YOLO edge run:")
print("1. Healthy Bed (Normal activity, green leaf coverage)")
print("2. Grasserie Outbreak (Milky white larvae detected, sluggish movement)")
print("3. Wilted Feed Stress (Rejecting feed, high leaf degradation)")
choice = input("Enter choice [1-3] (Default: 1): ").strip()

profile = "healthy"
if choice == "2":
    profile = "grasserie"
elif choice == "3":
    profile = "wilted"

print(f"\nStarting CV sensor feed in [{profile.upper()}] profile. Press Ctrl+C to terminate.\n")

frame_count = 0
try:
    while True:
        frame_count += 1
        
        # Base telemetry variables
        anomalies = 0
        movement = 85.0
        chewing = 80.0
        moisture = 75.0
        freshness = 90.0
        
        # Add random sensor noise
        noise_movement = random.uniform(-2.0, 2.0)
        noise_chewing = random.uniform(-3.0, 3.0)
        
        if profile == "healthy":
            # Normal variations
            movement = max(75.0, min(95.0, 85.0 + noise_movement))
            chewing = max(70.0, min(95.0, 82.0 + noise_chewing))
            anomalies = 0
        elif profile == "grasserie":
            # Grasserie profile: High anomalies, sluggish larvae, no chewing
            movement = max(20.0, min(50.0, 38.0 + noise_movement))
            chewing = max(5.0, min(20.0, 12.0 + noise_chewing))
            anomalies = random.randint(6, 12)
        elif profile == "wilted":
            # Wilted feed: Low chewing speed, leaves moisture drop
            movement = max(55.0, min(75.0, 65.0 + noise_movement))
            chewing = max(10.0, min(30.0, 22.0 + noise_chewing))
            anomalies = random.randint(1, 3)
            moisture = 45.0 + random.uniform(-2, 2)
            freshness = 30.0 + random.uniform(-3, 3)

        # Assemble JSON payload matching our server API structure
        payload = {
            "silkwormTelemetry": {
                "movementActivity": round(movement, 2),
                "chewingSpeed": round(chewing, 2),
                "larvaeAnomaliesCount": anomalies
            }
        }
        
        # If wilted, also stream leaf moisture and freshness sensors
        if profile == "wilted":
            payload["leafTelemetry"] = {
                "moisture": round(moisture, 2),
                "freshnessIndex": round(freshness, 2)
            }

        # Send HTTP POST request
        req_data = json.dumps(payload).encode('utf-8')
        req = urllib.request.Request(
            SERVER_URL, 
            data=req_data, 
            headers={'Content-Type': 'application/json'}
        )
        
        try:
            with urllib.request.urlopen(req, timeout=3) as response:
                res_body = response.read().decode('utf-8')
                res_json = json.loads(res_body)
                
                print(f"[Frame #{frame_count:04d}] YOLO Model Inference:")
                print(f"   -> Detections: Healthy Larvae: {random.randint(45, 60)} | Anomaly Spots: {anomalies}")
                print(f"   -> Telemetry : Movement: {payload['silkwormTelemetry']['movementActivity']}% | Chewing: {payload['silkwormTelemetry']['chewingSpeed']}%")
                if "leafTelemetry" in payload:
                    print(f"   -> Leaves    : Moisture: {payload['leafTelemetry']['moisture']}% | Freshness: {payload['leafTelemetry']['freshnessIndex']}%")
                print(f"   -> API Status: Server synced health score: {res_json['status']['silkwormHealthScore']}% | Outbreak risk: {res_json['status']['outbreakRisk']}%")
                print("----------------------------------------------------------")
                
        except urllib.error.URLError as e:
            print(f"[Frame #{frame_count:04d}] API Connection Error: {e.reason}")
            print("Make sure server.js is running locally at http://localhost:5000")
            print("----------------------------------------------------------")
            
        time.sleep(STREAM_INTERVAL)

except KeyboardInterrupt:
    print("\nCV sensor simulation feed terminated by user. Exiting.")
