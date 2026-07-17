import os
import re
import random
from datetime import datetime, timedelta, timezone
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from pymongo import MongoClient
from fastapi import FastAPI, HTTPException, Depends, Header
from pydantic import BaseModel
from argon2 import PasswordHasher
import argon2
import jwt

# ---------- MongoDB setup ----------

load_dotenv()

CONNECTION_STRING = os.getenv("MONGO")

client = MongoClient(CONNECTION_STRING)

db = client["BigTest"]
collection = db["Test"]

app = FastAPI()
ph = PasswordHasher()


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# --------- Validation Patterns ----------
EMAIL_PATTERN = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.com$"
PASSWORD_PATTERN = r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$"


# ---------- JWT setup ----------
JWT_SECRET = os.getenv("JWT_SECRET", "dev-secret-change-me")
JWT_ALGORITHM = "HS256"
TOKEN_LIFETIME_HOURS = 12

# Create a JWT access token for a given account document. The token will include the user_id and role, and will expire after TOKEN_LIFETIME_HOURS.
def create_access_token(doc: dict) -> str:

    payload = {
        "sub": str(doc["user_id"]),
        "role": doc.get("role", "user"),
        "exp": datetime.now(timezone.utc) + timedelta(hours=TOKEN_LIFETIME_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def get_current_account(authorization: str = Header(None)) -> dict:
    """FastAPI dependency: the Python equivalent of the PDF's JwtAuthenticationFilter.
    Reads the Authorization header, validates the token, returns the account doc."""
    if authorization is None or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not logged in. Missing token.")

    token = authorization[7:]

    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired. Please log in again.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token. Please log in again.")

    doc = collection.find_one({"user_id": int(payload["sub"])})
    if doc is None:
        raise HTTPException(status_code=401, detail="Account no longer exists.")
    return doc


# --------- Helper functions ----------
# Creates a unique user_id by generating random integers until it finds one that isn't already in the database.
def generate_unique_user_id() -> int:
    # same idea as the original random.randint loop, just checked against Mongo instead of a dict
    while True:
        candidate = random.randint(1, 100000000)
        if collection.find_one({"user_id": candidate}) is None:
            return candidate

# Creates a unique username by checking if the username already exists in the database. Returns True if the username is unique, False otherwise.
def generate_unique_username(username: str) -> bool:
    if collection.find_one({"login_username": username}) is None:
        return True
    return False

# Creates a unique email by checking if the email already exists in the database. Returns True if the email is unique, False otherwise.
def generate_unique_email(email: str) -> bool:
    if collection.find_one({"user_email": email}) is None:
        return True
    return False


# Converts a MongoDB document to a public dictionary that can be returned over the API.
def to_public_dict(doc: dict) -> dict:

    return {
        "user_id": doc["user_id"],
        "user_name": doc["user_name"],
        "user_email": doc["user_email"],
        "creation_date": doc["creation_date"],
        "user_balance": doc["user_balance"],
        "login_username": doc["login_username"],
    }

# Retrieves an account document by user_id, or raises a 404 error if not found.
def get_account_or_404(user_id: int) -> dict:
    doc = collection.find_one({"user_id": user_id})
    if doc is None:
        raise HTTPException(status_code=404, detail="No account found. Please create an account first.")
    return doc


# ---------- Request bodies ----------

class AccountCreateRequest(BaseModel):
    user_name: str
    user_email: str
    login_username: str
    password: str


class AmountRequest(BaseModel):
    amount: int


class PasswordRequest(BaseModel):
    password: str

class LoginRequest(BaseModel):
    login_username: str
    password: str


class ResetPasswordRequest(BaseModel):
    user_email: str
    new_password: str
    
# ---------- Endpoints ----------

# 1. Create Account (public)
@app.post("/api/accounts")
def create_account(payload: AccountCreateRequest):

    # validates the email the same way the original input loop did
    if not re.fullmatch(EMAIL_PATTERN, payload.user_email):
        raise HTTPException(status_code=400, detail="Invalid email format")

    # validates password strength the same way the original input loop did:
    # needs uppercase, lowercase, number, special symbol, 8+ chars
    if not re.fullmatch(PASSWORD_PATTERN, payload.password):
        raise HTTPException(
            status_code=400,
            detail="Password must be 8+ chars with upper, lower, digit, and symbol",
        )

    document = {
        "user_id": generate_unique_user_id(),
        "user_name": payload.user_name,
        "user_email": payload.user_email,
        "creation_date": datetime.now(),
        "user_balance": 0,
        "transaction_history": [],
        "transaction_time": [],
        "password": ph.hash(payload.password),
        "login_username": payload.login_username,
    }
    if not generate_unique_email(payload.user_email):
        raise HTTPException(status_code=400, detail="Email already in use")
    if not generate_unique_username(payload.login_username):
        raise HTTPException(status_code=400, detail="Username already in use")

    collection.insert_one(document)
    return to_public_dict(document)


# 2. View Account Details (protected: requires a valid token for THIS account)
@app.get("/api/accounts/{user_id}")
def view_account(user_id: int, current: dict = Depends(get_current_account)):
    if current["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="You can only view your own account.")
    return to_public_dict(current)


# 3. Verify Password (protected: requires a valid token for THIS account)
@app.post("/api/accounts/{user_id}/verify-password")
def verify_password(user_id: int, payload: PasswordRequest, current: dict = Depends(get_current_account)):
    if current["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="You can only verify your own account.")
    try:
        ph.verify(current["password"], payload.password)
        return {"valid": True}
    except argon2.exceptions.VerifyMismatchError:
        return {"valid": False}


# 4. Deposit (protected: requires a valid token for THIS account)
@app.post("/api/accounts/{user_id}/deposit")
def deposit(user_id: int, payload: AmountRequest, current: dict = Depends(get_current_account)):
    if current["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="You can only deposit into your own account.")

    # if deposit is not negative or zero it will go through
    if payload.amount <= 0:
        raise HTTPException(status_code=400, detail="Cannot Deposit a Negative Sum, Please Try Again.")

    collection.update_one(
        {"user_id": user_id},
        {
            "$inc": {"user_balance": payload.amount},
            "$push": {
                "transaction_history": payload.amount,
                "transaction_time": datetime.now(),
            },
        },
    )
    updated = collection.find_one({"user_id": user_id})
    return to_public_dict(updated)


# 5. Withdraw (protected: requires a valid token for THIS account)
@app.post("/api/accounts/{user_id}/withdraw")
def withdraw(user_id: int, payload: AmountRequest, current: dict = Depends(get_current_account)):
    if current["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="You can only withdraw from your own account.")

    # if withdraw is within the boundaries of the user balance it will go through
    if payload.amount <= 0 or payload.amount > current["user_balance"]:
        raise HTTPException(
            status_code=400,
            detail="Cannot Withdraw an Amount over the User Balance, Please Try Again.",
        )

    collection.update_one(
        {"user_id": user_id},
        {
            "$inc": {"user_balance": -payload.amount},
            "$push": {
                "transaction_history": -payload.amount,
                "transaction_time": datetime.now(),
            },
        },
    )
    updated = collection.find_one({"user_id": user_id})
    return to_public_dict(updated)


# 6. Transaction History (protected: requires a valid token for THIS account)
@app.get("/api/accounts/{user_id}/transactions")
def transaction_history(user_id: int, current: dict = Depends(get_current_account)):
    if current["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="You can only view your own transactions.")
    doc = current

    history = []
    # walks through each transaction that has happened Deposit or Withdraw
    for amount, time in zip(doc["transaction_history"], doc["transaction_time"]):
        if amount > 0:
            history.append({"type": "Deposit", "amount": amount, "time": time})
        else:
            history.append({"type": "Withdraw", "amount": -amount, "time": time})

    return {"transactions": history}




# Login: verifies the password, then ISSUES a signed JWT
@app.post("/api/login")
def login(payload: LoginRequest):
    doc = collection.find_one({"login_username": payload.login_username})
    if doc is None:
        raise HTTPException(status_code=404, detail="No account with that username.")

    try:
        ph.verify(doc["password"], payload.password)
    except argon2.exceptions.VerifyMismatchError:
        raise HTTPException(status_code=401, detail="Incorrect password.")

    return {
        "access_token": create_access_token(doc),
        "token_type": "bearer",
        "account": to_public_dict(doc),
    }


# Reset password: finds the account by email and sets a new password
@app.post("/api/reset-password")
def reset_password(payload: ResetPasswordRequest):
    doc = collection.find_one({"user_email": payload.user_email})
    if doc is None:
        raise HTTPException(status_code=404, detail="No account with that email.")

    if not re.fullmatch(PASSWORD_PATTERN, payload.new_password):
        raise HTTPException(
            status_code=400,
            detail="Password must be 8+ chars with upper, lower, digit, and symbol",
        )

    collection.update_one(
        {"user_email": payload.user_email},
        {"$set": {"password": ph.hash(payload.new_password)}},
    )
    return {"reset": True}


# Close account: verifies the password, then permanently deletes the account
@app.delete("/api/accounts/{user_id}")
def delete_account(user_id: int, payload: PasswordRequest, current: dict = Depends(get_current_account)):
    if current["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="You can only close your own account.")

    # re-check the password before anything destructive, even with a valid token
    try:
        ph.verify(current["password"], payload.password)
    except argon2.exceptions.VerifyMismatchError:
        raise HTTPException(status_code=401, detail="That password is incorrect.")

    collection.delete_one({"user_id": user_id})
    return {"deleted": True}

# run it:  uvicorn main:app --reload