from fastapi import APIRouter, HTTPException
from database import supabase
from schemas import TestCaseCreate

router = APIRouter()

@router.post("/testcases")
def create_testcase(body: TestCaseCreate):
    try:
        res = supabase.table("test_cases").insert(body.model_dump()).execute()
        if not res.data:
            raise HTTPException(status_code=500, detail="Failed to create test case")
        return res.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/testcases/{question_id}")
def get_testcases(question_id: str):
    try:
        res = supabase.table("test_cases").select("*").eq("question_id", question_id).order("created_at").execute()
        return res.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/testcases/public/{question_id}")
def get_public_testcases(question_id: str):
    try:
        res = supabase.table("test_cases").select("*").eq("question_id", question_id).eq("is_hidden", False).order("created_at").execute()
        return res.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
