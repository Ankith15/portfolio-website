from pydantic import BaseModel, Field
from typing import Optional, List, Union, Dict, Any
from datetime import date

class Projects(BaseModel):
    name: Optional[str] = Field(None, description="Name of the project")
    area: Optional[str] = Field(None, description="Is it frontend, backend or Genai?")
    major_tools: List[str] = Field(default_factory=list, description="Major tools used in this project")
    all_tools: List[str] = Field(default_factory=list, description="All major and minor tools used in the project")
    short_description: Optional[str] = Field(None, description="Small description of the project for the website")
    description: List[str] = Field(default_factory=list, description="Detailed information about the project")
    contributors: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Name and link of github for contributors")
    status: bool = Field(True, description="To show in the website or not")
    link: Optional[str] = Field(None, description="Link of the project")

class ExperienceBase(BaseModel):
    company_name: str = Field(..., description="Name of the company")
    role: str = Field(..., description="Role or position held at the company")
    start_date: Optional[Union[str, date]] = Field(None, description="Joining date of the company (e.g. '2022-05' or 'May 2022')")
    end_date: Optional[Union[str, date]] = Field(None, description="Leaving date or 'Present'")
    is_working: bool = Field(False, description="If currently working in the company")
    mode: Optional[str] = Field(None, description="Work mode (e.g. Onsite, Remote, Hybrid)")
    order: Optional[int] = Field(None, description="Chronological display order (1 = earliest)")
    short_description: Optional[str] = Field(None, description="Short summary of the work experience")
    projects: List[Projects] = Field(default_factory=list, description="Detailed projects completed at this company")

class ExperienceCreate(ExperienceBase):
    pass

class ExperienceUpdate(BaseModel):
    company_name: Optional[str] = Field(None, description="Name of the company")
    role: Optional[str] = Field(None, description="Role or position held at the company")
    start_date: Optional[Union[str, date]] = Field(None, description="Joining date")
    end_date: Optional[Union[str, date]] = Field(None, description="Leaving date")
    is_working: Optional[bool] = Field(None, description="Currently working status")
    mode: Optional[str] = Field(None, description="Work mode (e.g. Onsite, Remote, Hybrid)")
    order: Optional[int] = Field(None, description="Chronological display order")
    short_description: Optional[str] = Field(None, description="Short summary")
    projects: Optional[List[Projects]] = Field(None, description="List of projects")

class ExperienceResponse(ExperienceBase):
    id: str = Field(..., description="Unique MongoDB document ID")

    class Config:
        from_attributes = True

# Alias for backward compatibility
ExperianceItems = ExperienceBase
