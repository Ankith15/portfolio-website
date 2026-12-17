from pydantic import BaseModel, Field
from typing import Optional, List

class BlogBase(BaseModel):
    title: str = Field(..., description="Title of the technical blog")
    platform: Optional[str] = Field("Medium", description="Publishing platform (e.g. Medium, Substack, Dev.to)")
    url: str = Field(..., description="Link to read the blog article")
    tools: List[str] = Field(default_factory=list, description="Tools and technologies discussed in the article")
    summary: Optional[str] = Field(None, description="Short summary / key takeaways from the blog")
    status: bool = Field(True, description="Whether to display this blog on the website")
    order: Optional[int] = Field(0, description="Display order")

class BlogCreate(BlogBase):
    pass

class BlogUpdate(BaseModel):
    title: Optional[str] = Field(None, description="Title of the technical blog")
    platform: Optional[str] = Field(None, description="Publishing platform")
    url: Optional[str] = Field(None, description="Link to read the blog article")
    tools: Optional[List[str]] = Field(None, description="Tools and technologies discussed")
    summary: Optional[str] = Field(None, description="Short summary")
    status: Optional[bool] = Field(None, description="Visibility status")
    order: Optional[int] = Field(None, description="Display order")

class BlogResponse(BlogBase):
    id: str = Field(..., description="Unique MongoDB document ID")

    class Config:
        from_attributes = True
