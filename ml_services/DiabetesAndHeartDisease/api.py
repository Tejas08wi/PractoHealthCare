from pathlib import Path

import numpy as np
import pickle
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel


BASE_DIR = Path(__file__).resolve().parent
DIABETES_MODEL_PATH = BASE_DIR / 'trained_model.sav'
HEART_MODEL_PATH = BASE_DIR / 'heart_disease_model.sav'

try:
    diabetes_model = pickle.load(open(DIABETES_MODEL_PATH, 'rb'))
    heart_model = pickle.load(open(HEART_MODEL_PATH, 'rb'))
except Exception as error:
    raise RuntimeError(f'Failed to load ML models: {error}') from error


class DiabetesRequest(BaseModel):
    pregnancies: float
    glucose: float
    bloodPressure: float
    skinThickness: float
    insulin: float
    bmi: float
    diabetesPedigreeFunction: float
    age: float


class HeartRequest(BaseModel):
    age: float
    sex: int
    cp: float
    trestbps: float
    chol: float
    fbs: int
    restecg: int
    thalach: float
    exang: int
    oldpeak: float
    slope: int
    ca: int
    thal: int


app = FastAPI(title='Health Risk Prediction API', version='1.0.0')


@app.get('/health')
def health_check():
    return {'status': 'ok', 'service': 'diabetes-heart-prediction'}


@app.post('/predict/diabetes')
def predict_diabetes(payload: DiabetesRequest):
    try:
        features = np.array([
            [
                payload.pregnancies,
                payload.glucose,
                payload.bloodPressure,
                payload.skinThickness,
                payload.insulin,
                payload.bmi,
                payload.diabetesPedigreeFunction,
                payload.age,
            ]
        ])
        prediction = int(diabetes_model.predict(features)[0])
        return {
            'prediction': prediction,
            'label': 'At Risk' if prediction == 1 else 'Low Risk',
        }
    except Exception as error:
        raise HTTPException(status_code=500, detail=f'Diabetes prediction failed: {error}')


@app.post('/predict/heart')
def predict_heart(payload: HeartRequest):
    try:
        features = np.array([
            [
                payload.age,
                payload.sex,
                payload.cp,
                payload.trestbps,
                payload.chol,
                payload.fbs,
                payload.restecg,
                payload.thalach,
                payload.exang,
                payload.oldpeak,
                payload.slope,
                payload.ca,
                payload.thal,
            ]
        ])
        prediction = int(heart_model.predict(features)[0])
        return {
            'prediction': prediction,
            'label': 'At Risk' if prediction == 1 else 'Low Risk',
        }
    except Exception as error:
        raise HTTPException(status_code=500, detail=f'Heart prediction failed: {error}')
