from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class UserProfile(Base):
    __tablename__ = "user_profile"

    id = Column(Integer, primary_key=True, index=True)
    age = Column(Integer, nullable=True)
    sex = Column(String, nullable=True)
    occupation = Column(String, nullable=True)
    hobbies = Column(String, nullable=True)  # comma-separated

class Dream(Base):
    __tablename__ = "dreams"

    id = Column(Integer, primary_key=True, index=True)
    transcript = Column(String)
    sleep_quality = Column(Integer)  # 0-10
    stress_level = Column(Integer)   # 0-10
    social_energy = Column(Integer)  # 0-10
    selected_agent = Column(String, nullable=True)
    image_url = Column(String, nullable=True)
    dream_title = Column(String, nullable=True)
    bedtime = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    analyses = relationship("AgentAnalysis", back_populates="dream", cascade="all, delete-orphan")

class AgentAnalysis(Base):
    __tablename__ = "agent_analyses"

    id = Column(Integer, primary_key=True, index=True)
    dream_id = Column(Integer, ForeignKey("dreams.id"))
    agent_type = Column(String)  # "Freudian", "Jungian", "BioSocial"
    title = Column(String, nullable=True)  # dynamic title per agent
    content = Column(String)

    dream = relationship("Dream", back_populates="analyses")
