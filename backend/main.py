from fastapi import FastAPI, Depends, HTTPException, status, File, UploadFile, Form
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from datetime import timedelta, datetime
import io
import os
from PIL import Image

import auth
import database
import ml_services

app = FastAPI(title="Cattle ML Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

@app.on_event("startup")
async def startup_event():
    ml_services.load_models()

async def get_current_user(token: str = Depends(oauth2_scheme)):
    payload = auth.decode_access_token(token)
    if payload is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid auth credentials")
    username: str = payload.get("sub")
    if username is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid auth credentials")
    user = database.get_user(username)
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return username

@app.post("/register")
async def register(username: str = Form(...), password: str = Form(...)):
    hashed_pw = auth.get_password_hash(password)
    success = database.create_user(username, hashed_pw)
    if not success:
        raise HTTPException(status_code=400, detail="Username already exists")
    return {"message": "User registered successfully"}

@app.post("/login")
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user = database.get_user(form_data.username)
    if not user or not auth.verify_password(form_data.password, user["hashed_password"]):
        raise HTTPException(status_code=400, detail="Incorrect username or password")
    
    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"sub": form_data.username}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/predict/breed")
async def predict_breed(
    file: UploadFile = File(...), 
    current_user: str = Depends(get_current_user)
):
    try:
        contents = await file.read()
        image = Image.open(io.BytesIO(contents)).convert("RGB")
        prediction = ml_services.predict_breed(image)
        if "error" in prediction:
            raise HTTPException(status_code=500, detail=prediction["error"])
        return prediction
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/predict/disease")
async def predict_disease(
    file: UploadFile = File(...), 
    current_user: str = Depends(get_current_user)
):
    try:
        contents = await file.read()
        image = Image.open(io.BytesIO(contents)).convert("RGB")
        prediction = ml_services.predict_disease(image)
        if "error" in prediction:
            raise HTTPException(status_code=500, detail=prediction["error"])
        return prediction
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/cattle/save")
async def save_cattle_history(
    model_type: str = Form(...),
    prediction: str = Form(...),
    confidence: str = Form(...),
    current_user: str = Depends(get_current_user)
):
    record = {
        "model_type": model_type,
        "prediction": prediction,
        "confidence": confidence,
        "timestamp": datetime.now().isoformat()
    }
    database.add_cattle_history(current_user, record)
    return {"message": "Record saved successfully"}

@app.get("/cattle/history")
async def get_history(current_user: str = Depends(get_current_user)):
    history = database.get_cattle_history(current_user)
    return {"history": history, "username": current_user}

frontend_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend")
app.mount("/", StaticFiles(directory=frontend_path, html=True), name="frontend")
