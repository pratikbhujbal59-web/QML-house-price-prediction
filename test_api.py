import requests
import time
import json

base_url = "http://127.0.0.1:5000"

print("Waiting for server to finish training and start...")
# Wait up to 10 seconds for the model to train and backend to be ready
for i in range(10):
    try:
        response = requests.get(f"{base_url}/api/status")
        if response.status_code == 200:
            data = response.json()
            print(f"Status check {i+1}: {data}")
            if data['status'] == 'ready':
                print("Model is ready!")
                break
        else:
            print(f"Status check {i+1} returned code {response.status_code}")
    except Exception as e:
        print(f"Status check {i+1} failed: {e}")
    time.sleep(2)

print("\nTesting /api/dataset endpoint...")
try:
    response = requests.get(f"{base_url}/api/dataset")
    if response.status_code == 200:
        data = response.json()
        print(f"Successfully retrieved dataset with {len(data['area'])} items.")
    else:
        print(f"Dataset endpoint returned status {response.status_code}")
except Exception as e:
    print(f"Dataset request failed: {e}")

print("\nTesting /api/predict endpoint with Area=1500, Bedrooms=3...")
payload = {
    "area": 1500,
    "bedrooms": 3
}

try:
    response = requests.post(
        f"{base_url}/api/predict",
        headers={"Content-Type": "application/json"},
        data=json.dumps(payload)
    )
    if response.status_code == 200:
        res_data = response.json()
        print("Prediction Response:")
        print(json.dumps(res_data, indent=2))
        print(f"\nSUCCESS: Predicted House Price for Area=1500, Bedrooms=3 is: {res_data['predicted_price']} Lakhs")
    else:
        print(f"Predict endpoint returned status {response.status_code}: {response.text}")
except Exception as e:
    print(f"Predict request failed: {e}")
