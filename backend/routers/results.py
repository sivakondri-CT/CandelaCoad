from fastapi import APIRouter, HTTPException
from database import supabase

router = APIRouter()

def submission_timestamp(submission):
    return submission.get("submitted_at") or submission.get("created_at") or ""

@router.get("/results")
def get_results():
    try:
        try:
            subs_res = supabase.table("submissions").select("*").order("submitted_at", desc=True).execute()
        except Exception:
            subs_res = supabase.table("submissions").select("*").execute()
        submissions = subs_res.data or []

        candidates_res = supabase.table("candidates").select("id, name, email").execute()
        candidates = {c["id"]: c for c in (candidates_res.data or [])}

        questions_res = supabase.table("questions").select("id, assessment_id, title, marks").execute()
        questions = {q["id"]: q for q in (questions_res.data or [])}

        assessments_res = supabase.table("assessments").select("id, title").execute()
        assessment_map = {a["id"]: a["title"] for a in (assessments_res.data or [])}

        from collections import defaultdict
        candidate_assessment_scores = defaultdict(
            lambda: {
                "candidate": None,
                "assessment_id": None,
                "attempts_by_question": defaultdict(list),
            }
        )

        for sub in submissions:
            candidate = candidates.get(sub.get("candidate_id"), {})
            question = questions.get(sub.get("question_id"), {})
            assessment_id = question.get("assessment_id")
            if not assessment_id:
                continue

            key = f"{sub['candidate_id']}_{assessment_id}"

            candidate_assessment_scores[key]["candidate"] = candidate
            candidate_assessment_scores[key]["candidate_id"] = sub["candidate_id"]
            candidate_assessment_scores[key]["assessment_id"] = assessment_id
            candidate_assessment_scores[key]["attempts_by_question"][sub.get("question_id")].append({
                "submission_id": sub.get("id"),
                "question_id": sub.get("question_id"),
                "question_title": question.get("title", "Unknown question"),
                "language": sub.get("language", ""),
                "code": sub.get("code", ""),
                "score": sub.get("score", 0),
                "marks": question.get("marks", 0),
                "passed_count": sub.get("passed_count", 0),
                "failed_count": sub.get("failed_count", 0),
                "submitted_at": sub.get("submitted_at") or sub.get("created_at"),
            })

        results = []
        for data in candidate_assessment_scores.values():
            total_score = 0
            total_marks = 0
            question_results = []

            for attempts in data["attempts_by_question"].values():
                sorted_attempts = sorted(attempts, key=submission_timestamp, reverse=True)
                latest_attempt = {
                    **sorted_attempts[0],
                    "attempt_count": len(sorted_attempts),
                    "attempts": sorted_attempts,
                }

                total_score += latest_attempt["score"]
                total_marks += latest_attempt["marks"]
                question_results.append(latest_attempt)

            question_results.sort(key=lambda result: result["question_title"])
            percentage = round((total_score / total_marks) * 100, 1) if total_marks > 0 else 0

            results.append({
                "candidate_id": data["candidate_id"],
                "candidate_name": data["candidate"].get("name", "Unknown") if data["candidate"] else "Unknown",
                "candidate_email": data["candidate"].get("email", "") if data["candidate"] else "",
                "assessment_id": data["assessment_id"],
                "assessment_title": assessment_map.get(data["assessment_id"], "Unknown"),
                "total_score": total_score,
                "total_marks": total_marks,
                "percentage": percentage,
                "question_results": question_results,
            })

        results.sort(key=lambda x: x["total_score"], reverse=True)

        for i, r in enumerate(results, 1):
            r["rank"] = i

        scores = [r["total_score"] for r in results]
        stats = {
            "total_candidates": len(set(r["candidate_id"] for r in results)),
            "average_score": round(sum(scores) / len(scores), 2) if scores else 0,
            "highest_score": max(scores) if scores else 0,
            "lowest_score": min(scores) if scores else 0,
        }

        return {"results": results, "stats": stats}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
