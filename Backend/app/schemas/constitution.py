from pydantic import BaseModel


class ConstitutionRuleIn(BaseModel):
    raw_text: str


class ConstitutionRuleOut(BaseModel):
    id: str
    raw_text: str
    directive_type: str
    target: str
    condition: str

    class Config:
        from_attributes = True
