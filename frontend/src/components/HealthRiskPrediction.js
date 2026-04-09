import React, { useState } from 'react';

const defaultDiabetes = {
  pregnancies: '',
  glucose: '',
  bloodPressure: '',
  skinThickness: '',
  insulin: '',
  bmi: '',
  diabetesPedigreeFunction: '',
  age: ''
};

const defaultHeart = {
  age: '',
  sex: '1',
  cp: '',
  trestbps: '',
  chol: '',
  fbs: '0',
  restecg: '0',
  thalach: '',
  exang: '0',
  oldpeak: '',
  slope: '1',
  ca: '0',
  thal: '2'
};

const defaultMaternal = {
  age: '',
  diastolicBP: '',
  bloodSugar: '',
  bodyTemp: '',
  heartRate: ''
};

const defaultFetal = {
  baselineValue: '',
  accelerations: '',
  fetalMovement: '',
  uterineContractions: '',
  lightDecelerations: '',
  severeDecelerations: '',
  prolonguedDecelerations: '',
  abnormalShortTermVariability: '',
  meanShortTermVariability: '',
  percentageAbnormalLongTermVariability: '',
  meanLongTermVariability: '',
  histogramWidth: '',
  histogramMin: '',
  histogramMax: '',
  histogramNumberOfPeaks: '',
  histogramNumberOfZeroes: '',
  histogramMode: '',
  histogramMean: '',
  histogramMedian: '',
  histogramVariance: '',
  histogramTendency: ''
};

const toNumberPayload = (values) =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, Number(value)]));

const RiskBadge = ({ label }) => {
  const lowLabels = ['Low Risk', 'Normal'];
  const mediumLabels = ['Medium Risk', 'Suspect'];

  let className = 'bg-red-100 text-red-700 border-red-200';
  if (lowLabels.includes(label)) {
    className = 'bg-green-100 text-green-700 border-green-200';
  } else if (mediumLabels.includes(label)) {
    className = 'bg-yellow-100 text-yellow-700 border-yellow-200';
  }

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${className}`}>
      {label}
    </span>
  );
};

const HealthRiskPrediction = ({ token }) => {
  const [activeTab, setActiveTab] = useState('diabetes');
  const [diabetesValues, setDiabetesValues] = useState(defaultDiabetes);
  const [heartValues, setHeartValues] = useState(defaultHeart);
  const [maternalValues, setMaternalValues] = useState(defaultMaternal);
  const [fetalValues, setFetalValues] = useState(defaultFetal);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const tabs = [
    { id: 'diabetes', label: 'Diabetes' },
    { id: 'heart', label: 'Heart' },
    { id: 'maternal', label: 'Maternal' },
    { id: 'fetal', label: 'Fetal' }
  ];

  const activeValuesByTab = {
    diabetes: diabetesValues,
    heart: heartValues,
    maternal: maternalValues,
    fetal: fetalValues
  };

  const endpointByTab = {
    diabetes: 'diabetes',
    heart: 'heart',
    maternal: 'maternal',
    fetal: 'fetal'
  };

  const predictLabelByTab = {
    diabetes: 'Diabetes',
    heart: 'Heart Risk',
    maternal: 'Maternal Risk',
    fetal: 'Fetal Health'
  };

  const submitPrediction = async (event) => {
    event.preventDefault();
    setError('');
    setResult(null);

    const values = activeValuesByTab[activeTab];
    const hasEmpty = Object.values(values).some((value) => value === '');

    if (hasEmpty) {
      setError('Please fill all fields before prediction.');
      return;
    }

    setLoading(true);

    try {
      const endpoint = endpointByTab[activeTab];
      const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/predictions/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(toNumberPayload(values))
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.message || 'Unable to generate prediction.');
      }

      setResult(payload.data || null);
    } catch (requestError) {
      setError(requestError.message || 'Failed to generate prediction.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-400';

  return (
    <div className="card mt-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-900">Health Risk Prediction</h2>
        <div className="inline-flex bg-gray-100 rounded-lg p-1 gap-1 flex-wrap">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 text-xs rounded-md ${
                activeTab === tab.id ? 'bg-white shadow text-primary-700' : 'text-gray-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={submitPrediction} className="space-y-4">
        {activeTab === 'diabetes' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input className={inputClass} placeholder="Pregnancies" value={diabetesValues.pregnancies} onChange={(e) => setDiabetesValues((prev) => ({ ...prev, pregnancies: e.target.value }))} />
            <input className={inputClass} placeholder="Glucose" value={diabetesValues.glucose} onChange={(e) => setDiabetesValues((prev) => ({ ...prev, glucose: e.target.value }))} />
            <input className={inputClass} placeholder="Blood Pressure" value={diabetesValues.bloodPressure} onChange={(e) => setDiabetesValues((prev) => ({ ...prev, bloodPressure: e.target.value }))} />
            <input className={inputClass} placeholder="Skin Thickness" value={diabetesValues.skinThickness} onChange={(e) => setDiabetesValues((prev) => ({ ...prev, skinThickness: e.target.value }))} />
            <input className={inputClass} placeholder="Insulin" value={diabetesValues.insulin} onChange={(e) => setDiabetesValues((prev) => ({ ...prev, insulin: e.target.value }))} />
            <input className={inputClass} placeholder="BMI" value={diabetesValues.bmi} onChange={(e) => setDiabetesValues((prev) => ({ ...prev, bmi: e.target.value }))} />
            <input className={inputClass} placeholder="Pedigree Function" value={diabetesValues.diabetesPedigreeFunction} onChange={(e) => setDiabetesValues((prev) => ({ ...prev, diabetesPedigreeFunction: e.target.value }))} />
            <input className={inputClass} placeholder="Age" value={diabetesValues.age} onChange={(e) => setDiabetesValues((prev) => ({ ...prev, age: e.target.value }))} />
          </div>
        )}

        {activeTab === 'heart' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input className={inputClass} placeholder="Age" value={heartValues.age} onChange={(e) => setHeartValues((prev) => ({ ...prev, age: e.target.value }))} />
            <input className={inputClass} placeholder="Sex (0/1)" value={heartValues.sex} onChange={(e) => setHeartValues((prev) => ({ ...prev, sex: e.target.value }))} />
            <input className={inputClass} placeholder="Chest Pain Type (cp)" value={heartValues.cp} onChange={(e) => setHeartValues((prev) => ({ ...prev, cp: e.target.value }))} />
            <input className={inputClass} placeholder="Resting BP" value={heartValues.trestbps} onChange={(e) => setHeartValues((prev) => ({ ...prev, trestbps: e.target.value }))} />
            <input className={inputClass} placeholder="Cholesterol" value={heartValues.chol} onChange={(e) => setHeartValues((prev) => ({ ...prev, chol: e.target.value }))} />
            <input className={inputClass} placeholder="FBS (0/1)" value={heartValues.fbs} onChange={(e) => setHeartValues((prev) => ({ ...prev, fbs: e.target.value }))} />
            <input className={inputClass} placeholder="Rest ECG" value={heartValues.restecg} onChange={(e) => setHeartValues((prev) => ({ ...prev, restecg: e.target.value }))} />
            <input className={inputClass} placeholder="Max Heart Rate" value={heartValues.thalach} onChange={(e) => setHeartValues((prev) => ({ ...prev, thalach: e.target.value }))} />
            <input className={inputClass} placeholder="Exercise Angina (0/1)" value={heartValues.exang} onChange={(e) => setHeartValues((prev) => ({ ...prev, exang: e.target.value }))} />
            <input className={inputClass} placeholder="Oldpeak" value={heartValues.oldpeak} onChange={(e) => setHeartValues((prev) => ({ ...prev, oldpeak: e.target.value }))} />
            <input className={inputClass} placeholder="Slope" value={heartValues.slope} onChange={(e) => setHeartValues((prev) => ({ ...prev, slope: e.target.value }))} />
            <input className={inputClass} placeholder="CA" value={heartValues.ca} onChange={(e) => setHeartValues((prev) => ({ ...prev, ca: e.target.value }))} />
            <input className={inputClass} placeholder="Thal" value={heartValues.thal} onChange={(e) => setHeartValues((prev) => ({ ...prev, thal: e.target.value }))} />
          </div>
        )}

        {activeTab === 'maternal' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input className={inputClass} placeholder="Age" value={maternalValues.age} onChange={(e) => setMaternalValues((prev) => ({ ...prev, age: e.target.value }))} />
            <input className={inputClass} placeholder="Diastolic BP" value={maternalValues.diastolicBP} onChange={(e) => setMaternalValues((prev) => ({ ...prev, diastolicBP: e.target.value }))} />
            <input className={inputClass} placeholder="Blood Sugar" value={maternalValues.bloodSugar} onChange={(e) => setMaternalValues((prev) => ({ ...prev, bloodSugar: e.target.value }))} />
            <input className={inputClass} placeholder="Body Temperature" value={maternalValues.bodyTemp} onChange={(e) => setMaternalValues((prev) => ({ ...prev, bodyTemp: e.target.value }))} />
            <input className={inputClass} placeholder="Heart Rate" value={maternalValues.heartRate} onChange={(e) => setMaternalValues((prev) => ({ ...prev, heartRate: e.target.value }))} />
          </div>
        )}

        {activeTab === 'fetal' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input className={inputClass} placeholder="Baseline Value" value={fetalValues.baselineValue} onChange={(e) => setFetalValues((prev) => ({ ...prev, baselineValue: e.target.value }))} />
            <input className={inputClass} placeholder="Accelerations" value={fetalValues.accelerations} onChange={(e) => setFetalValues((prev) => ({ ...prev, accelerations: e.target.value }))} />
            <input className={inputClass} placeholder="Fetal Movement" value={fetalValues.fetalMovement} onChange={(e) => setFetalValues((prev) => ({ ...prev, fetalMovement: e.target.value }))} />
            <input className={inputClass} placeholder="Uterine Contractions" value={fetalValues.uterineContractions} onChange={(e) => setFetalValues((prev) => ({ ...prev, uterineContractions: e.target.value }))} />
            <input className={inputClass} placeholder="Light Decelerations" value={fetalValues.lightDecelerations} onChange={(e) => setFetalValues((prev) => ({ ...prev, lightDecelerations: e.target.value }))} />
            <input className={inputClass} placeholder="Severe Decelerations" value={fetalValues.severeDecelerations} onChange={(e) => setFetalValues((prev) => ({ ...prev, severeDecelerations: e.target.value }))} />
            <input className={inputClass} placeholder="Prolongued Decelerations" value={fetalValues.prolonguedDecelerations} onChange={(e) => setFetalValues((prev) => ({ ...prev, prolonguedDecelerations: e.target.value }))} />
            <input className={inputClass} placeholder="Abnormal ST Variability" value={fetalValues.abnormalShortTermVariability} onChange={(e) => setFetalValues((prev) => ({ ...prev, abnormalShortTermVariability: e.target.value }))} />
            <input className={inputClass} placeholder="Mean ST Variability" value={fetalValues.meanShortTermVariability} onChange={(e) => setFetalValues((prev) => ({ ...prev, meanShortTermVariability: e.target.value }))} />
            <input className={inputClass} placeholder="% Abnormal LT Variability" value={fetalValues.percentageAbnormalLongTermVariability} onChange={(e) => setFetalValues((prev) => ({ ...prev, percentageAbnormalLongTermVariability: e.target.value }))} />
            <input className={inputClass} placeholder="Mean LT Variability" value={fetalValues.meanLongTermVariability} onChange={(e) => setFetalValues((prev) => ({ ...prev, meanLongTermVariability: e.target.value }))} />
            <input className={inputClass} placeholder="Histogram Width" value={fetalValues.histogramWidth} onChange={(e) => setFetalValues((prev) => ({ ...prev, histogramWidth: e.target.value }))} />
            <input className={inputClass} placeholder="Histogram Min" value={fetalValues.histogramMin} onChange={(e) => setFetalValues((prev) => ({ ...prev, histogramMin: e.target.value }))} />
            <input className={inputClass} placeholder="Histogram Max" value={fetalValues.histogramMax} onChange={(e) => setFetalValues((prev) => ({ ...prev, histogramMax: e.target.value }))} />
            <input className={inputClass} placeholder="Histogram #Peaks" value={fetalValues.histogramNumberOfPeaks} onChange={(e) => setFetalValues((prev) => ({ ...prev, histogramNumberOfPeaks: e.target.value }))} />
            <input className={inputClass} placeholder="Histogram #Zeroes" value={fetalValues.histogramNumberOfZeroes} onChange={(e) => setFetalValues((prev) => ({ ...prev, histogramNumberOfZeroes: e.target.value }))} />
            <input className={inputClass} placeholder="Histogram Mode" value={fetalValues.histogramMode} onChange={(e) => setFetalValues((prev) => ({ ...prev, histogramMode: e.target.value }))} />
            <input className={inputClass} placeholder="Histogram Mean" value={fetalValues.histogramMean} onChange={(e) => setFetalValues((prev) => ({ ...prev, histogramMean: e.target.value }))} />
            <input className={inputClass} placeholder="Histogram Median" value={fetalValues.histogramMedian} onChange={(e) => setFetalValues((prev) => ({ ...prev, histogramMedian: e.target.value }))} />
            <input className={inputClass} placeholder="Histogram Variance" value={fetalValues.histogramVariance} onChange={(e) => setFetalValues((prev) => ({ ...prev, histogramVariance: e.target.value }))} />
            <input className={inputClass} placeholder="Histogram Tendency" value={fetalValues.histogramTendency} onChange={(e) => setFetalValues((prev) => ({ ...prev, histogramTendency: e.target.value }))} />
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-primary-700 disabled:opacity-60"
          >
            {loading ? 'Predicting...' : `Predict ${predictLabelByTab[activeTab]}`}
          </button>
          {result?.label && <RiskBadge label={result.label} />}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        {result && (
          <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
            <p className="text-sm text-gray-700">
              Prediction: <span className="font-semibold">{result.label}</span>
            </p>
            <p className="text-xs text-gray-500 mt-1">
              This is an ML screening estimate, not a medical diagnosis. Please consult a doctor for confirmation.
            </p>
          </div>
        )}
      </form>
    </div>
  );
};

export default HealthRiskPrediction;
