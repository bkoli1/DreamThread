from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

# --- User Profile ---
class UserProfileBase(BaseModel):
    age: Optional[int] = None
    sex: Optional[str] = None
    occupation: Optional[str] = None
    hobbies: Optional[str] = None

class UserProfileCreate(UserProfileBase):
    pass

class UserProfileSchema(UserProfileBase):
    id: int
    class Config:
        from_attributes = True

# --- Agent Analysis ---
class AgentAnalysisSchema(BaseModel):
    agent_type: str
    title: Optional[str] = None
    content: str

    class Config:
        from_attributes = True

# --- Dream ---
class DreamBase(BaseModel):
    transcript: str
    sleep_quality: int
    stress_level: int
    social_energy: int
    bedtime: Optional[str] = None

class DreamCreate(DreamBase):
    pass

class DreamUpdate(BaseModel):
    selected_agent: str

class DreamSchema(DreamBase):
    id: int
    selected_agent: Optional[str] = None
    image_url: Optional[str] = None
    dream_title: Optional[str] = None
    bedtime: Optional[str] = None
    created_at: datetime
    analyses: List[AgentAnalysisSchema] = []

    class Config:
        from_attributes = True

# --- Profile Stats ---
class ProfileStats(BaseModel):
    archetype_mix: dict
    average_stats: dict
    subconscious_summary: str
    user_profile: Optional[UserProfileSchema] = None
