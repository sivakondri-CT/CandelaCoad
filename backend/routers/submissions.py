from fastapi import APIRouter, HTTPException
from database import db, now_iso, serialize_doc, serialize_many, with_ids
from schemas import RunCodeRequest, SubmitCodeRequest
from executor.code_runner import execute_code

router = APIRouter()

@router.post("/run")
def run_code(body: RunCodeRequest):
    try:
        output, exec_time, error = execute_code(body.language, body.code, body.input_data)
        return {
            "output": output,
            "error": error,
            "execution_time": exec_time,
            "passed": not bool(error),
        }
    except Exception as e:
        return {"output": "", "error": str(e), "execution_time": 0, "passed": False}

@router.post("/submit")
def submit_code(body: SubmitCodeRequest):
    try:
        missing_fields = [
            field
            for field in ["candidate_id", "question_id", "assessment_id", "language"]
            if not getattr(body, field).strip()
        ]
        if missing_fields:
            raise HTTPException(
                status_code=400,
                detail=f"Missing required submit field(s): {', '.join(missing_fields)}",
            )

        test_cases = serialize_many(db.test_cases.find({"question_id": body.question_id}).sort("created_at", 1))

        if not test_cases:
            raise HTTPException(status_code=400, detail="No test cases found")

        question = serialize_doc(db.questions.find_one({"id": body.question_id}, {"marks": 1, "assessment_id": 1}))
        if not question:
            raise HTTPException(status_code=404, detail="Question not found")
        marks = question["marks"]

        passed = 0
        failed = 0
        results = []

        for tc in test_cases:
            output, exec_time, error = execute_code(body.language, body.code, tc["input_data"])
            actual = output.strip()
            expected = tc["expected_output"].strip()
            is_pass = (actual == expected) and not error

            if is_pass:
                passed += 1
            else:
                failed += 1

            results.append({
                "test_case_id": tc["id"],
                "is_hidden": tc["is_hidden"],
                "passed": is_pass,
                "actual_output": actual if not tc["is_hidden"] else None,
                "expected_output": expected if not tc["is_hidden"] else None,
                "error": error if not tc["is_hidden"] else None,
                "execution_time": exec_time,
            })

        total = len(test_cases)
        score = int(round((passed / total) * marks)) if total > 0 else 0

        submission_data = {
            "candidate_id": body.candidate_id,
            "question_id": body.question_id,
            "assessment_id": body.assessment_id,
            "language": body.language,
            "code": body.code,
            "score": score,
            "passed_count": passed,
            "failed_count": failed,
            "submitted_at": now_iso(),
            "created_at": now_iso(),
        }

        submission_doc = with_ids(submission_data)
        db.submissions.insert_one(submission_doc)

        return {
            "score": score,
            "passed_count": passed,
            "failed_count": failed,
            "total_test_cases": total,
            "marks": marks,
            "results": results,
            "submission": serialize_doc(submission_doc),
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
