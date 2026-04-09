from pathlib import Path

import numpy as np
import pickle
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel


BASE_DIR = Path(__file__).resolve().parent

MATERNAL_MODEL_PATH = BASE_DIR / 'finalized_maternal_model.sav'
MATERNAL_SCALER_PATH = BASE_DIR / 'maternal_scaler.sav'
FETAL_MODEL_PATH = BASE_DIR / 'fetal_model.sav'
FETAL_SCALER_PATH = BASE_DIR / 'fetal_scaler.sav'


try:
    maternal_model = pickle.load(open(MATERNAL_MODEL_PATH, 'rb'))
    maternal_scaler = pickle.load(open(MATERNAL_SCALER_PATH, 'rb'))
    fetal_model = pickle.load(open(FETAL_MODEL_PATH, 'rb'))
    fetal_scaler = pickle.load(open(FETAL_SCALER_PATH, 'rb'))
except Exception as error:
    raise RuntimeError(f'Failed to load maternal/fetal ML assets: {error}') from error


class MaternalRequest(BaseModel):
    age: float
    diastolicBP: float
    bloodSugar: float
    bodyTemp: float
    heartRate: float


class FetalRequest(BaseModel):
    baselineValue: float
    accelerations: float
    fetalMovement: float
    uterineContractions: float
    lightDecelerations: float
    severeDecelerations: float
    prolonguedDecelerations: float
    abnormalShortTermVariability: float
    meanShortTermVariability: float
    percentageAbnormalLongTermVariability: float
    meanLongTermVariability: float
    histogramWidth: float
    histogramMin: float
    histogramMax: float
    histogramNumberOfPeaks: float
    histogramNumberOfZeroes: float
    histogramMode: float
    histogramMean: float
    histogramMedian: float
    histogramVariance: float
    histogramTendency: float


def get_maternal_label(prediction: int) -> str:
    if prediction == 0:
        return 'Low Risk'
    if prediction == 1:
        return 'Medium Risk'
    return 'High Risk'


def get_fetal_label(prediction: int) -> str:
    if prediction in (0, 1):
        return 'Normal'
    if prediction == 2:
        return 'Suspect'
    return 'Pathological'


app = FastAPI(title='Maternal and Fetal Prediction API', version='1.0.0')


@app.get('/health')
def health_check():
    return {'status': 'ok', 'service': 'maternal-fetal-prediction'}


@app.post('/predict/maternal')
def predict_maternal(payload: MaternalRequest):
    try:
        features = np.array(
            [[payload.age, payload.diastolicBP, payload.bloodSugar, payload.bodyTemp, payload.heartRate]]
        )
        scaled = maternal_scaler.transform(features)
        prediction = int(maternal_model.predict(scaled)[0])
        return {'prediction': prediction, 'label': get_maternal_label(prediction)}
    except Exception as error:
        raise HTTPException(status_code=500, detail=f'Maternal prediction failed: {error}')


@app.post('/predict/fetal')
def predict_fetal(payload: FetalRequest):
    try:
        features = np.array(
            [
                [
                    payload.baselineValue,
                    payload.accelerations,
                    payload.fetalMovement,
                    payload.uterineContractions,
                    payload.lightDecelerations,
                    payload.severeDecelerations,
                    payload.prolonguedDecelerations,
                    payload.abnormalShortTermVariability,
                    payload.meanShortTermVariability,
                    payload.percentageAbnormalLongTermVariability,
                    payload.meanLongTermVariability,
                    payload.histogramWidth,
                    payload.histogramMin,
                    payload.histogramMax,
                    payload.histogramNumberOfPeaks,
                    payload.histogramNumberOfZeroes,
                    payload.histogramMode,
                    payload.histogramMean,
                    payload.histogramMedian,
                    payload.histogramVariance,
                    payload.histogramTendency,
                ]
            ]
        )
        scaled = fetal_scaler.transform(features)
        prediction = int(fetal_model.predict(scaled)[0])
        return {'prediction': prediction, 'label': get_fetal_label(prediction)}
    except Exception as error:
        raise HTTPException(status_code=500, detail=f'Fetal prediction failed: {error}')
