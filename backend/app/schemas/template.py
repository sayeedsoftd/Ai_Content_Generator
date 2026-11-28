from typing import Optional
from datetime import datetime
from pydantic import BaseModel

class TemplateResponse(BaseModel):
    id: int
    slug: str
    name: str
    description: str
    category: str
    icon: str
    default_tone: str
    is_premium: bool
    is_active: bool
    credit_cost: int = 1

    class Config:
        from_attributes = True
