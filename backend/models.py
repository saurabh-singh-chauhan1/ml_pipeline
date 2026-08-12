from sqlalchemy import Column, Integer, String, DateTime
from datetime import datetime

from database import Base


class RepositoryAnalysis(Base):
    __tablename__ = "repository_analyses"

    id = Column(Integer, primary_key=True, index=True)
    owner = Column(String, nullable=False)
    repo = Column(String, nullable=False)
    stars = Column(Integer)
    forks = Column(Integer)
    total_files = Column(Integer)
    total_directories = Column(Integer)
    analyzed_at = Column(DateTime, default=datetime.utcnow)