from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

class AboutItemBase(BaseModel):
    name: str = Field(..., description="Name of the person")
    role: Optional[str] = Field(None, description="Primary title or current role")
    detail: str = Field(..., description="Details about the person which includes everything")
    short_detail: str = Field(..., description="This contains the details for the website")
    email: Optional[str] = Field(None, description="Contact email address")
    phone: Optional[str] = Field(None, description="Contact phone number")
    github_url: Optional[str] = Field(None, description="GitHub profile URL")
    linkedin_url: Optional[str] = Field(None, description="LinkedIn profile URL")
    portfolio_url: Optional[str] = Field(None, description="Portfolio website URL")
    permanent_address: Optional[str] = Field(None, description="Permanent address of the person")
    current_address: Optional[str] = Field(None, description="Current location of the person")
    permanent_address_link: Optional[str] = Field(None, description="Link of the permanent address")
    current_address_link: Optional[str] = Field(None, description="Link of current address")
    skills: Dict[str, List[str]] = Field(default_factory=dict, description="Technical skills grouped by category")
    education: List[Dict[str, Any]] = Field(default_factory=list, description="Academic education entries")

class AboutItemCreate(AboutItemBase):
    pass

class AboutItemUpdate(BaseModel):
    name: Optional[str] = Field(None, description="Name of the person")
    role: Optional[str] = Field(None, description="Primary title or current role")
    detail: Optional[str] = Field(None, description="Details about the person which includes everything")
    short_detail: Optional[str] = Field(None, description="This contains the details for the website")
    email: Optional[str] = Field(None, description="Contact email address")
    phone: Optional[str] = Field(None, description="Contact phone number")
    github_url: Optional[str] = Field(None, description="GitHub profile URL")
    linkedin_url: Optional[str] = Field(None, description="LinkedIn profile URL")
    portfolio_url: Optional[str] = Field(None, description="Portfolio website URL")
    permanent_address: Optional[str] = Field(None, description="Permanent address of the person")
    current_address: Optional[str] = Field(None, description="Current location of the person")
    permanent_address_link: Optional[str] = Field(None, description="Link of the permanent address")
    current_address_link: Optional[str] = Field(None, description="Link of current address")
    skills: Optional[Dict[str, List[str]]] = Field(None, description="Technical skills grouped by category")
    education: Optional[List[Dict[str, Any]]] = Field(None, description="Academic education entries")

class AboutItemResponse(AboutItemBase):
    id: str = Field(..., description="Unique MongoDB document ID")

    class Config:
        from_attributes = True

# Aliases for backward compatibility
AboutItems = AboutItemBase

class About(BaseModel):
    about: List[AboutItemResponse] = Field(default_factory=list)