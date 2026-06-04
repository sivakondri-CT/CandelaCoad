from fastapi import APIRouter, HTTPException
from database import supabase
from schemas import AssessmentCreate

router = APIRouter()

@router.post("/assessments")
def create_assessment(body: AssessmentCreate):
    try:
        res = supabase.table("assessments").insert(body.model_dump()).execute()
        if not res.data:
            raise HTTPException(status_code=500, detail="Failed to create assessment")
        return res.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/assessments")
def list_assessments():
    try:
        res = supabase.table("assessments").select("*").order("created_at", desc=True).execute()
        return res.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/assessments/{assessment_id}")
def get_assessment(assessment_id: str):
    try:
        res = supabase.table("assessments").select("*").eq("id", assessment_id).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Assessment not found")
        return res.data[0]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
