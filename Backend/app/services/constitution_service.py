import re
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.constitution import ConstitutionRule

TARGET_KEYWORDS = ["password", "location", "health", "medical", "political", "religion",
                    "salary", "relationship", "interview", "financial"]


def parse_rule(raw_text: str) -> dict:
    """Lightweight rule parser — extracts directive type and target from natural language."""
    text = raw_text.lower()
    target = next((kw for kw in TARGET_KEYWORDS if kw in text), "")

    if "never" in text and ("infer" in text or "assume" in text):
        directive_type = "never_infer"
    elif "never" in text or "don't" in text or "do not" in text:
        directive_type = "restrict"
    elif "ask" in text or "confirm" in text or "check with me" in text:
        directive_type = "require_confirmation"
    elif "delete" in text or "expire" in text or "forget" in text:
        directive_type = "auto_expire"
    elif "only" in text or "outside" in text or "within" in text:
        directive_type = "scope_limit"
    else:
        directive_type = "restrict"

    days_match = re.search(r"(\d+)\s*day", text)
    condition = f"{days_match.group(1)} days" if days_match else raw_text

    return {"directive_type": directive_type, "target": target, "condition": condition}


async def get_rules(db: AsyncSession, user_id: str) -> list[ConstitutionRule]:
    result = await db.execute(select(ConstitutionRule).where(ConstitutionRule.user_id == user_id))
    return list(result.scalars().all())


def rules_to_dicts(rules: list[ConstitutionRule]) -> list[dict]:
    return [
        {"raw_text": r.raw_text, "directive_type": r.directive_type, "target": r.target, "condition": r.condition}
        for r in rules
    ]
