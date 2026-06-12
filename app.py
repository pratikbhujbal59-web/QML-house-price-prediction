import os
import pandas as pd
import numpy as np
from flask import Flask, jsonify, request, render_template
from flask_cors import CORS
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import MinMaxScaler
from sklearn.metrics import mean_absolute_error

from qiskit.circuit.library import ZZFeatureMap
from qiskit_machine_learning.kernels import FidelityQuantumKernel
from qiskit_machine_learning.algorithms import QSVR

app = Flask(__name__, template_folder='templates', static_folder='static')
CORS(app)

# ==========================
# Dataset
# ==========================
raw_data = {
    "Area": [
        800, 900, 1000, 1100, 1200,
        1300, 1400, 1500, 1600, 1700,
        1800, 1900, 2000, 2100, 2200,
        2300, 2400, 2500, 2600, 2700
    ],
    "Bedrooms": [
        2, 2, 2, 2, 3,
        3, 3, 3, 3, 4,
        4, 4, 4, 4, 5,
        5, 5, 5, 5, 5
    ],
    "Price": [
        30, 32, 35, 38, 45,
        48, 52, 58, 62, 68,
        72, 76, 80, 84, 90,
        94, 98, 102, 108, 115
    ]
}

df = pd.DataFrame(raw_data)

# Features and Target
X = df[["Area", "Bedrooms"]]
y = df["Price"]

# Scaling
scaler = MinMaxScaler()
X_scaled = scaler.fit_transform(X)

# Train Test Split
X_train, X_test, y_train, y_test = train_test_split(
    X_scaled,
    y,
    test_size=0.2,
    random_state=42
)

# Global variables to hold model status and MAE
model_status = "training"
mae_value = 0.0
qsvr_model = None

def train_model():
    global qsvr_model, mae_value, model_status
    print("Training Quantum Support Vector Regressor (QSVR)...")
    try:
        # Feature Map
        feature_map = ZZFeatureMap(
            feature_dimension=2,
            reps=1
        )

        # Quantum Kernel
        kernel = FidelityQuantumKernel(
            feature_map=feature_map
        )

        # QSVR Model
        qsvr = QSVR(
            quantum_kernel=kernel
        )

        # Training
        qsvr.fit(X_train, y_train)

        # Prediction for evaluation
        predictions = qsvr.predict(X_test)

        # Evaluation
        mae_value = mean_absolute_error(y_test, predictions)
        qsvr_model = qsvr
        model_status = "ready"
        print(f"QSVR training completed successfully! MAE: {mae_value:.4f}")
    except Exception as e:
        model_status = f"failed: {str(e)}"
        print(f"Error training model: {e}")

# Train the model on startup
train_model()

@app.route('/')
def home():
    return render_template('index.html')

@app.route('/api/status', methods=['GET'])
def get_status():
    return jsonify({
        "status": model_status,
        "mae": float(round(mae_value, 4)) if qsvr_model else None
    })

@app.route('/api/dataset', methods=['GET'])
def get_dataset():
    # Return raw data for scatter plots and visualization
    return jsonify({
        "area": raw_data["Area"],
        "bedrooms": raw_data["Bedrooms"],
        "price": raw_data["Price"]
    })

@app.route('/api/predict', methods=['POST'])
def predict():
    global qsvr_model
    if not qsvr_model:
        return jsonify({"error": f"Model is not ready. Status: {model_status}"}), 503

    try:
        data = request.get_json()
        area = float(data.get('area', 1500))
        bedrooms = int(data.get('bedrooms', 3))

        # Scale features
        new_house = np.array([[area, bedrooms]])
        new_house_scaled = scaler.transform(new_house)

        # Inference
        predicted_price = qsvr_model.predict(new_house_scaled)
        prediction_val = float(predicted_price[0])

        return jsonify({
            "area": area,
            "bedrooms": bedrooms,
            "predicted_price": round(prediction_val, 2),
            "unit": "Lakhs"
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 400

if __name__ == '__main__':
    # Make sure subdirectories templates and static exist
    os.makedirs('templates', exist_ok=True)
    os.makedirs('static', exist_ok=True)
    app.run(debug=True, port=5000)
