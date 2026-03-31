import json
import os

DB_FILE = os.path.join(os.path.dirname(__file__), "data.json")

def load_db():
    if not os.path.exists(DB_FILE):
        return {"users": {}}
    try:
        with open(DB_FILE, "r") as f:
            return json.load(f)
    except Exception:
        return {"users": {}}

def save_db(data):
    with open(DB_FILE, "w") as f:
        json.dump(data, f, indent=4)

def get_user(username: str):
    db = load_db()
    return db["users"].get(username)

def create_user(username: str, hashed_password: str):
    db = load_db()
    if username in db["users"]:
        return False
    db["users"][username] = {
        "hashed_password": hashed_password,
        "cattle_history": []
    }
    save_db(db)
    return True

def add_cattle_history(username: str, record: dict):
    db = load_db()
    if username in db["users"]:
        if "cattle_history" not in db["users"][username]:
            db["users"][username]["cattle_history"] = []
        db["users"][username]["cattle_history"].append(record)
        save_db(db)
        return True
    return False

def get_cattle_history(username: str):
    db = load_db()
    if username in db["users"]:
        return db["users"][username].get("cattle_history", [])
    return []
