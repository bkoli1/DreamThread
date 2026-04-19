from fastapi import FastAPI, Depends, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
import models, schemas, database, ai_service
import os
from database import engine, get_db

# Ensure image storage directory exists
IMAGE_STORAGE_PATH = "static/images"
os.makedirs(IMAGE_STORAGE_PATH, exist_ok=True)

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="DreamThread API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- User Profile ---

@app.get("/profile/user", response_model=schemas.UserProfileSchema)
def get_user_profile(db: Session = Depends(get_db)):
    profile = db.query(models.UserProfile).first()
    if not profile:
        profile = models.UserProfile()
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile

@app.put("/profile/user", response_model=schemas.UserProfileSchema)
def update_user_profile(data: schemas.UserProfileCreate, db: Session = Depends(get_db)):
    profile = db.query(models.UserProfile).first()
    if not profile:
        profile = models.UserProfile(**data.dict())
        db.add(profile)
    else:
        for key, val in data.dict().items():
            setattr(profile, key, val)
    db.commit()
    db.refresh(profile)
    return profile

# --- Dreams ---

def _get_profile_dict(db: Session) -> dict:
    """Helper to fetch profile as a dict for AI prompts."""
    profile = db.query(models.UserProfile).first()
    if not profile:
        return {}
    return {
        "age": profile.age,
        "sex": profile.sex,
        "occupation": profile.occupation,
        "hobbies": profile.hobbies,
    }

@app.post("/dreams", response_model=schemas.DreamSchema)
async def record_dream(dream: schemas.DreamCreate, db: Session = Depends(get_db)):
    db_dream = models.Dream(
        transcript=dream.transcript,
        sleep_quality=dream.sleep_quality,
        stress_level=dream.stress_level,
        social_energy=dream.social_energy,
        bedtime=dream.bedtime
    )
    db.add(db_dream)
    db.commit()
    db.refresh(db_dream)
    
    # Fetch user profile for context injection
    profile_data = _get_profile_dict(db)
    
    # Generate Agent Analyses (async parallel calls to Ollama)
    analyses = await ai_service.AIService.generate_analyses(
        dream.transcript, dream.stress_level, dream.social_energy, dream.bedtime, profile_data
    )
    for analysis in analyses:
        db_analysis = models.AgentAnalysis(
            dream_id=db_dream.id,
            agent_type=analysis["agent_type"],
            title=analysis["title"],
            content=analysis["content"]
        )
        db.add(db_analysis)
    
    db.commit()
    db.refresh(db_dream)
    return db_dream

@app.get("/dreams", response_model=List[schemas.DreamSchema])
def get_dreams(db: Session = Depends(get_db)):
    return db.query(models.Dream).order_by(models.Dream.created_at.desc()).all()

@app.get("/dreams/{dream_id}", response_model=schemas.DreamSchema)
def get_dream(dream_id: int, db: Session = Depends(get_db)):
    db_dream = db.query(models.Dream).filter(models.Dream.id == dream_id).first()
    if not db_dream:
        raise HTTPException(status_code=404, detail="Dream not found")
    return db_dream

@app.delete("/dreams/{dream_id}")
def delete_dream(dream_id: int, db: Session = Depends(get_db)):
    db_dream = db.query(models.Dream).filter(models.Dream.id == dream_id).first()
    if not db_dream:
        raise HTTPException(status_code=404, detail="Dream not found")
    
    # 1. Cleanup conserved image if it exists
    image_filename = f"{dream_id}.png"
    image_path = os.path.join(IMAGE_STORAGE_PATH, image_filename)
    if os.path.exists(image_path):
        try:
            os.remove(image_path)
            print(f"[DreamThread] Deleted cached image for dream {dream_id}")
        except Exception as e:
            print(f"[DreamThread] Failed to delete image file: {e}")
            
    # 2. Delete from database
    db.delete(db_dream)
    db.commit()
    return {"message": "Dream deleted successfully"}

@app.patch("/dreams/{dream_id}/select-agent", response_model=schemas.DreamSchema)
def select_agent(dream_id: int, update: schemas.DreamUpdate, db: Session = Depends(get_db)):
    db_dream = db.query(models.Dream).filter(models.Dream.id == dream_id).first()
    if not db_dream:
        raise HTTPException(status_code=404, detail="Dream not found")
    
    db_dream.selected_agent = update.selected_agent
    
    # Find the selected agent's analysis to use for image prompt + title
    selected_analysis = None
    for a in db_dream.analyses:
        if a.agent_type == update.selected_agent:
            selected_analysis = a
            break
    
    agent_content = selected_analysis.content if selected_analysis else ""
    agent_title = selected_analysis.title if selected_analysis else "Untitled Vision"
    
    db_dream.dream_title = agent_title
    db_dream.image_url = ai_service.AIService.generate_image_url(db_dream.id)
    
    db.commit()
    db.refresh(db_dream)
    return db_dream

# --- Image Proxy ---

@app.get("/dreams/{dream_id}/image")
async def get_dream_image(dream_id: int, db: Session = Depends(get_db)):
    db_dream = db.query(models.Dream).filter(models.Dream.id == dream_id).first()
    if not db_dream:
        raise HTTPException(status_code=404, detail="Dream not found")
    
    # Check if image is already saved on disk
    image_filename = f"{dream_id}.png"
    image_path = os.path.join(IMAGE_STORAGE_PATH, image_filename)
    
    if os.path.exists(image_path):
        with open(image_path, "rb") as f:
            return Response(content=f.read(), media_type="image/png")

    # If not saved, generate it
    # Smart Manifestation: Use the AI-generated title for better image relevance
    image_prompt_text = db_dream.dream_title or db_dream.transcript[:100]
    
    image_data = None
    is_real_ai = False

    # Attempt local generation first
    image_data = await ai_service.AIService.fetch_local_image_data(
        image_prompt_text, db_dream.selected_agent or "Jungian"
    )
    if image_data:
        is_real_ai = True
    
    # Fallback to backend-mediated external proxy if local fails
    if not image_data:
        print(f"[DreamThread] Local generation skipped for dream {dream_id}, trying Smart Proxy...")
        image_data = await ai_service.AIService.fetch_external_image_proxy(
            image_prompt_text, db_dream.selected_agent or "Jungian"
        )
        if image_data:
            is_real_ai = True
        
    # FINAL GUARANTEE: Keyword-Aware Procedural Vibe Fallback
    if not image_data:
        print(f"[DreamThread] All AI generation failed for dream {dream_id}, generating keyword-aware vibe fallback...")
        image_data = ai_service.AIService.generate_vibe_placeholder(
            db_dream.selected_agent or "Jungian", 
            db_dream.transcript,
            db_dream.id
        )
    
    # Save the generated image ONLY if it came from a real AI service
    if image_data and is_real_ai:
        try:
            with open(image_path, "wb") as f:
                f.write(image_data)
            print(f"[DreamThread] Saved manifested AI image for dream {dream_id} to disk.")
        except Exception as e:
            print(f"[DreamThread] Failed to save image for dream {dream_id}: {e}")
        
    return Response(content=image_data, media_type="image/png")

# --- Profile Stats ---

@app.get("/profile", response_model=schemas.ProfileStats)
def get_profile_stats(db: Session = Depends(get_db)):
    dreams = db.query(models.Dream).all()
    
    counts = {"Freudian": 0, "Jungian": 0, "BioSocial": 0}
    for d in dreams:
        if d.selected_agent in counts:
            counts[d.selected_agent] += 1
            
    avg_stats = {
        "sleep_quality": sum(d.sleep_quality for d in dreams) / len(dreams) if dreams else 0,
        "stress_level": sum(d.stress_level for d in dreams) / len(dreams) if dreams else 0,
        "social_energy": sum(d.social_energy for d in dreams) / len(dreams) if dreams else 0,
    }
    
    summary = ai_service.AIService.generate_subconscious_summary(dreams)
    
    # Include user profile
    profile = db.query(models.UserProfile).first()
    profile_schema = None
    if profile:
        profile_schema = schemas.UserProfileSchema.model_validate(profile)
    
    return {
        "archetype_mix": counts,
        "average_stats": avg_stats,
        "subconscious_summary": summary,
        "user_profile": profile_schema,
    }

# --- Sleep Scientist Chat ---
class ChatMessage(schemas.BaseModel):
    role: str
    content: str

class ChatPayload(schemas.BaseModel):
    message: str
    history: List[ChatMessage]

@app.post("/chat/sleep-scientist")
async def chat_sleep_scientist(payload: ChatPayload, db: Session = Depends(get_db)):
    dreams = db.query(models.Dream).all()
    avg_stats = {
        "sleep_quality": sum(d.sleep_quality for d in dreams) / len(dreams) if dreams else 5,
        "stress_level": sum(d.stress_level for d in dreams) / len(dreams) if dreams else 5,
    }
    
    # Calculate most frequent bedtime
    bedtimes = [d.bedtime for d in dreams if d.bedtime]
    frequent_bedtime = max(set(bedtimes), key=bedtimes.count) if bedtimes else "11:00 PM"
    
    profile_data = _get_profile_dict(db)
    
    bot_response = await ai_service.AIService.chat_sleep_scientist(
        payload.message, payload.history, avg_stats, frequent_bedtime, profile_data
    )
    
    return {"response": bot_response}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
