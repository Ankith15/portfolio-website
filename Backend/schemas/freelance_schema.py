from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class FreelanceBase(BaseModel):
    company_name: str = Field(..., description="Name of the client project / company")
    area: Optional[str] = Field("backend", description="Is it frontend, backend or GenAI?")
    project_status: Optional[str] = Field(None, description="Display status label (e.g. Live, In Development)")
    major_tools: List[str] = Field(default_factory=list, description="Major tools used in this project")
    all_tools: List[str] = Field(default_factory=list, description="All major and minor tools used in the project")
    short_description: Optional[str] = Field(None, description="Small description of the project for the website")
    description: List[str] = Field(default_factory=list, description="Detailed information about the project")
    contributors: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Name and link of github for contributors")
    status: bool = Field(True, description="To show in the website or not")
    link: Optional[str] = Field(None, description="Link of the hosted website")

class FreelanceCreate(FreelanceBase):
    pass

class FreelanceUpdate(BaseModel):
    company_name: Optional[str] = Field(None, description="Name of the client project / company")
    area: Optional[str] = Field(None, description="Is it frontend, backend or GenAI?")
    project_status: Optional[str] = Field(None, description="Display status label")
    major_tools: Optional[List[str]] = Field(None, description="Major tools used in this project")
    all_tools: Optional[List[str]] = Field(None, description="All major and minor tools used in the project")
    short_description: Optional[str] = Field(None, description="Small description of the project")
    description: Optional[List[str]] = Field(None, description="Detailed information about the project")
    contributors: Optional[Dict[str, Any]] = Field(None, description="Contributors")
    status: Optional[bool] = Field(None, description="Visibility status")
    link: Optional[str] = Field(None, description="Link of the hosted website")

class FreelanceResponse(FreelanceBase):
    id: str = Field(..., description="Unique MongoDB document ID")

    class Config:
        from_attributes = True

# Alias for backward compatibility
Freelance = FreelanceBase