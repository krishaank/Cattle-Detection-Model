# Cattle Breed and Disease Detection System

![Project Banner](https://img.shields.io/badge/Project-Cattle%20Detection-blue?style=for-the-badge&logo=pytorch)

## 📌 Overview
An end-to-end cattle breed and disease detection web application. This project allows users to upload images of cattle to an AI-powered engine that quickly identifies the underlying breed using state-of-the-art Image Classification models. 

## 🚀 Features
- **Deep Learning Model:** Powered by pre-trained PyTorch ConvNeXt architecture designed specifically for robust animal breed detection.
- **RESTful API:** A fast and responsive set of backend endpoints built with FastAPI.
- **Secure Authentication:** Complete handling of user registration and login using modern JSON Web Tokens (JWT).
- **Interactive UI:** A highly modern, dynamic frontend created to provide users with visual excellence and ease of use.
- **Prediction History:** Tracks users' previous predictions to easily refer back to past results.

## 🛠️ Technology Stack
### Backend
- **Python 3.x**
- **FastAPI** (API Web framework)
- **PyTorch & Torchvision** (Deep Learning framework running ConvNeXt)
- **Uvicorn** (ASGI server)
- JSON-based User Database

### Frontend
- **HTML5 & Vanilla CSS**
- **JavaScript (Vanilla/React)** 
- Modern styling including glassmorphism and dynamic micro-animations.

## 🏗️ Folder Structure
- `/backend`: Contains the FastAPI application, PyTorch inference scripts, JWT authentication, and dependency requirements.
- `/frontend`: Contains the web interface, responsive styling (`index.css`), HTML layouts, and core JavaScript functionality.
- `/models`: Houses the dataset metadata and inference weight logic (`.pth` bundles).

## 💻 Running the Project Locally

### 1. Start the Backend
Navigate to the `backend` directory, install the requirements, and run the FastAPI server:

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```
The backend will typically be accessible via [http://127.0.0.1:8000](http://127.0.0.1:8000).

### 2. Start the Frontend
Navigate to the `frontend` directory. Depending on your configuration, you can use a simple HTTP server to serve the frontend:

```bash
cd frontend
# using simple python server
python -m http.server 3000
```
Open your browser and navigate to [http://127.0.0.1:3000](http://127.0.0.1:3000) (or the port you specified).

## 🔒 License
This project is for educational and research purposes.
