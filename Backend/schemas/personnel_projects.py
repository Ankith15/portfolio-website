from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class ProjectBase(BaseModel):
    name: str = Field(..., description="Name of the project")
    area: Optional[str] = Field(None, description="Is it frontend, backend, or GenAI?")
    category: Optional[str] = Field("personal", description="Category: 'personal' or 'professional'")
    company: Optional[str] = Field(None, description="Company or organization for professional projects")
    metrics: Optional[str] = Field(None, description="Key metric or highlight badge")
    order: Optional[int] = Field(None, description="Display order")
    major_tools: List[str] = Field(default_factory=list, description="Major tools used in this project")
    all_tools: List[str] = Field(default_factory=list, description="All major and minor tools used in the project")
    short_description: Optional[str] = Field(None, description="Small description of the project for the website")
    description: List[str] = Field(default_factory=list, description="Detailed information / bullet points about the project")
    contributors: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Name and link of github for contributors")
    status: bool = Field(True, description="To show in the website or not")
    link: Optional[str] = Field(None, description="Link of the project (e.g. GitHub or Live Demo)")
    github_link: Optional[str] = Field(None, description="Direct GitHub repository link")

class ProjectCreate(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    name: Optional[str] = Field(None, description="Name of the project")
    area: Optional[str] = Field(None, description="Area")
    category: Optional[str] = Field(None, description="Category: 'personal' or 'professional'")
    company: Optional[str] = Field(None, description="Company or organization")
    metrics: Optional[str] = Field(None, description="Key metric or highlight badge")
    order: Optional[int] = Field(None, description="Display order")
    major_tools: Optional[List[str]] = Field(None, description="Major tools")
    all_tools: Optional[List[str]] = Field(None, description="All tools")
    short_description: Optional[str] = Field(None, description="Short description")
    description: Optional[List[str]] = Field(None, description="Description list")
    contributors: Optional[Dict[str, Any]] = Field(None, description="Contributors")
    status: Optional[bool] = Field(None, description="Status")
    link: Optional[str] = Field(None, description="Live link")
    github_link: Optional[str] = Field(None, description="GitHub link")

class ProjectResponse(ProjectBase):
    id: str = Field(..., description="Unique MongoDB document ID")

    class Config:
        from_attributes = True

# Alias for backward compatibility
PersonnelProjects = ProjectBase
