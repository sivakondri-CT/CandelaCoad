from fastapi import APIRouter, HTTPException
from database import supabase
from schemas import BulkQuestionUpload, QuestionCreate

router = APIRouter()

@router.post("/questions")
def create_question(body: QuestionCreate):
    try:
        res = supabase.table("questions").insert(body.model_dump()).execute()
        if not res.data:
            raise HTTPException(status_code=500, detail="Failed to create question")
        return res.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/questions/bulk")
def upload_questions(body: BulkQuestionUpload):
    if not body.questions:
        raise HTTPException(status_code=400, detail="At least one question is required")

    created_questions = []
    created_test_cases = 0

    try:
        for question in body.questions:
            question_data = question.model_dump(exclude={"test_cases"})
            question_data["assessment_id"] = body.assessment_id

            question_res = supabase.table("questions").insert(question_data).execute()
            if not question_res.data:
                raise HTTPException(status_code=500, detail=f"Failed to create question: {question.title}")

            created_question = question_res.data[0]
            test_cases = [
                {
                    **test_case.model_dump(),
                    "question_id": created_question["id"],
                }
                for test_case in question.test_cases
            ]

            if test_cases:
                test_case_res = supabase.table("test_cases").insert(test_cases).execute()
                created_test_cases += len(test_case_res.data or [])

            created_question["test_cases_count"] = len(test_cases)
            created_questions.append(created_question)

        return {
            "created_questions": created_questions,
            "question_count": len(created_questions),
            "test_case_count": created_test_cases,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/questions/{assessment_id}")
def get_questions(assessment_id: str):
    try:
        res = supabase.table("questions").select("*").eq("assessment_id", assessment_id).order("created_at").execute()
        return res.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/question/{question_id}")
def get_question(question_id: str):
    try:
        res = supabase.table("questions").select("*").eq("id", question_id).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Question not found")
        return res.data[0]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
