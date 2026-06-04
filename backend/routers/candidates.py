from fastapi import APIRouter, HTTPException
from database import supabase
from schemas import CandidateLogin

router = APIRouter()

@router.post("/candidate/login")
def candidate_login(body: CandidateLogin):
    try:
        existing = supabase.table("candidates").select("*").eq("email", body.email).execute()
        if existing.data:
            candidate = existing.data[0]
            if candidate["name"] != body.name:
                upd = supabase.table("candidates").update({"name": body.name}).eq("id", candidate["id"]).execute()
                return upd.data[0]
            return candidate

        res = supabase.table("candidates").insert({"name": body.name, "email": body.email}).execute()
        if not res.data:
            raise HTTPException(status_code=500, detail="Failed to create candidate")
        return res.data[0]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/candidate/assessment/{assessment_id}")
def get_candidate_assessment(assessment_id: str):
    try:
        assessment_res = supabase.table("assessments").select("*").eq("id", assessment_id).execute()
        if not assessment_res.data:
            raise HTTPException(status_code=404, detail="Assessment not found")

        assessment = assessment_res.data[0]
        questions_res = supabase.table("questions").select("*").eq("assessment_id", assessment_id).order("created_at").execute()
        questions = questions_res.data

        for q in questions:
            visible_tc = supabase.table("test_cases").select("id, input_data, expected_output").eq("question_id", q["id"]).eq("is_hidden", False).execute()
            q["sample_test_cases"] = visible_tc.data

        assessment["questions"] = questions
        return assessment
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/candidate/start/{assessment_id}")
def start_assessment(assessment_id: str, candidate_id: str):
    try:
        existing = supabase.table("candidate_assessments").select("*").eq("candidate_id", candidate_id).eq("assessment_id", assessment_id).execute()
        if existing.data:
            return existing.data[0]

        res = supabase.table("candidate_assessments").insert({"candidate_id": candidate_id, "assessment_id": assessment_id}).execute()
        return res.data[0] if res.data else {}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
