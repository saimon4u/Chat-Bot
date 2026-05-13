from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
import requests
import json

from database import engine, get_db, Base
import models, schemas, auth

# Create database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI()

# Enable CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")

# --- Dependency ---
def get_current_user(db: Session = Depends(get_db), token: str = Depends(oauth2_scheme)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = auth.jwt.decode(token, auth.SECRET_KEY, algorithms=[auth.ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
        token_data = schemas.TokenData(username=username)
    except auth.JWTError:
        raise credentials_exception
    
    user = db.query(models.User).filter(models.User.username == token_data.username).first()
    if user is None:
        raise credentials_exception
    return user

# --- Authentication Endpoints ---
@app.post("/auth/register", response_model=schemas.UserOut)
def register(user: schemas.UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.username == user.username).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    hashed_password = auth.get_password_hash(user.password)
    new_user = models.User(username=user.username, hashed_password=hashed_password)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/auth/login", response_model=schemas.Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.username == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = auth.create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}

# --- Chat Management Endpoints ---

@app.get("/sessions", response_model=List[schemas.ChatSessionOut])
def get_sessions(current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(models.ChatSession).filter(models.ChatSession.user_id == current_user.id).all()

@app.post("/sessions", response_model=schemas.ChatSessionOut)
def create_session(session_data: schemas.ChatSessionCreate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    new_session = models.ChatSession(user_id=current_user.id, title=session_data.title)
    db.add(new_session)
    db.commit()
    db.refresh(new_session)
    return new_session

@app.get("/sessions/{session_id}", response_model=List[schemas.ChatMessageOut])
def get_session_messages(session_id: int, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    session = db.query(models.ChatSession).filter(models.ChatSession.id == session_id, models.ChatSession.user_id == current_user.id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session.messages

@app.post("/sessions/{session_id}/message", response_model=schemas.ChatMessageOut)
def send_message(session_id: int, message_data: schemas.ChatMessageCreate, current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    session = db.query(models.ChatSession).filter(models.ChatSession.id == session_id, models.ChatSession.user_id == current_user.id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    user_msg = models.ChatMessage(session_id=session_id, role="user", content=message_data.content)
    db.add(user_msg)
    db.commit()
    
    history = db.query(models.ChatMessage).filter(models.ChatMessage.session_id == session_id).all()
    prompt_context = "\n".join([f"{m.role}: {m.content}" for m in history])
    
    try:
        response = requests.post(
            "https://shed-kindle-unwomanly.ngrok-free.dev/api/generate",
            json={
                "model": "mistral",
                "prompt": prompt_context,
                "stream": False
            },
            timeout=30
        )
        response.raise_for_status()
        bot_content = response.json().get("response", "I'm sorry, I couldn't generate a response.")
    except Exception as e:
        bot_content = f"Error connecting to Ollama: {str(e)}"
    
    bot_msg = models.ChatMessage(session_id=session_id, role="assistant", content=bot_content)
    db.add(bot_msg)

    if not session.title:
        title = message_data.content.strip()[:60]
        if len(title) == 60:
            title += "..."
        session.title = title

    db.commit()
    db.refresh(bot_msg)
    
    return bot_msg

@app.get("/")
def read_root():
    return {"message": "Chatbot API is running"}

