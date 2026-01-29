@app.post("/api/match-cv-jobs")
async def match_cv_jobs_new(request: MatchCVJobsRequest):
    """
    🎯 Match CV với N job positions (FINAL HARDENED VERSION)
    - Mandatory strict matching
    - AI-safe normalization
    - Always return meaningful scores
    """
    try:
        print("\n🎯 ===== CV-JOB MATCHING START =====")
        print(f"👤 Candidate: {request.cv_data.full_name}")
        print(f"📌 Jobs received: {len(request.jobs)}")

        # =====================================================
        # 0. RESOLVE PRIMARY JOB (🔥 FIX DỨT ĐIỂM)
        # =====================================================
        primary_job_id = request.primary_job_id

        applied_job_ids = getattr(request, "applied_job_ids", None)
        if not primary_job_id and applied_job_ids:
            primary_job_id = applied_job_ids[0]

        print(f"⭐ Primary job resolved: {primary_job_id}")

        # =====================================================
        # 1. BUILD CV CONTEXT
        # =====================================================
        cv_context = f"""
ỨNG VIÊN PROFILE
━━━━━━━━━━━━━━━━━━━━━━━━━━━
Họ tên: {request.cv_data.full_name}
Email: {request.cv_data.email}
Điện thoại: {request.cv_data.phone_number or "Không có"}
Địa chỉ: {request.cv_data.address or "Không có"}

HỌC VẤN:
- Trường: {request.cv_data.university or "Không có"}
- Bằng cấp: {request.cv_data.education or "Không có"}

KINH NGHIỆM:
{request.cv_data.experience or "Không có"}

CV FULL TEXT (3500 ký tự đầu):
{request.cv_text[:3500]}
"""

        # =====================================================
        # 2. BUILD JOBS CONTEXT
        # =====================================================
        jobs_context = ""
        for idx, job in enumerate(request.jobs, start=1):
            is_primary = "⭐ PRIMARY (Ứng viên đã apply)" if job.id == primary_job_id else ""
            jobs_context += f"""
━━━━━━━━━━━━━━━━━━━━━━━━━━━
JOB #{idx}: {job.title} {is_primary}
━━━━━━━━━━━━━━━━━━━━━━━━━━━
ID: {job.id}
Title: {job.title}
Level: {job.level or "Không rõ"}
Department: {job.department or "Không rõ"}
Job type: {job.job_type or "Không rõ"}
Location: {job.location or "Không rõ"}

MÔ TẢ:
{job.description or "Không có"}

YÊU CẦU:
{job.requirements or "Không có"}

MANDATORY REQUIREMENTS:
{job.mandatory_requirements or "KHÔNG CÓ"}
"""

        # =====================================================
        # 3. SYSTEM PROMPT (ÉP OUTPUT CỰC CỨNG)
        # =====================================================
        system_prompt = """
Bạn là chuyên gia HR tuyển dụng IT với 15 năm kinh nghiệm đánh giá CV.

════════════════════════════════════
🎯 MỤC TIÊU
════════════════════════════════════

- Đánh giá CV với TỪNG job MỘT CÁCH ĐỘC LẬP
- Áp dụng mandatory strict matching
- Sau khi đánh giá tất cả job → so sánh và xác định job phù hợp nhất
- Không suy luận, không đoán

════════════════════════════════════
🔴 MANDATORY REQUIREMENTS (STRICT)
════════════════════════════════════

Với MỖI JOB, nếu có mandatory_requirements:

1. Phân tích từng yêu cầu bắt buộc và tách KEYWORDS cụ thể
   Ví dụ:
   - "3+ năm kinh nghiệm Backend" → ["backend", "3 năm" hoặc "3+"]
   - "Tốt nghiệp Cử nhân CNTT" → ["cử nhân", "công nghệ thông tin"]

2. Tìm BẰNG CHỨNG trong CV theo thứ tự ưu tiên:
   1️⃣ education
   2️⃣ university
   3️⃣ experience
   4️⃣ full CV text

3. QUY TẮC:
   - TÌM ĐỦ TẤT CẢ keywords → PASS
   - THIẾU BẤT KỲ keyword nào → FAIL
   - KHÔNG suy luận:
     ❌ "Có đại học" ≠ "Có cử nhân"
     ❌ "Có backend" ≠ "Có 3 năm backend"

════════════════════════════════════
🚨 FAIL MANDATORY
════════════════════════════════════

Nếu FAIL mandatory:

- match_score BẮT BUỘC ≤ 50
- weaknesses BẮT BUỘC có dòng:
  "❌ Không đáp ứng yêu cầu bắt buộc: <ghi rõ requirement thiếu>"
- Recommendation PHẢI nêu rõ:
  - Ứng viên có điểm mạnh gì
  - Nhưng KHÔNG đủ điều kiện vì thiếu requirement cụ thể

════════════════════════════════════
🟢 PASS MANDATORY / KHÔNG CÓ MANDATORY
════════════════════════════════════

Nếu PASS hoặc job không có mandatory:

- match_score: 51–100
- Đánh giá dựa trên:
  - Kinh nghiệm liên quan
  - Kỹ năng kỹ thuật
  - Level / seniority
  - Mức độ phù hợp với vai trò

════════════════════════════════════
📝 RECOMMENDATION – BẮT BUỘC CẤU TRÚC
════════════════════════════════════

Recommendation cho MỖI JOB (kể cả PASS hay FAIL) PHẢI:

- Dài 80–150 từ
- Có 3 PHẦN RÕ RÀNG:

1️⃣ Tổng quan mức độ phù hợp với job
2️⃣ Phân tích điểm mạnh chính (dựa trên CV)
3️⃣ Hạn chế / rủi ro / điều kiện cần bổ sung

⚠️ KHÔNG được viết chung chung:
❌ "Ứng viên phù hợp với vị trí"
❌ "Có kinh nghiệm liên quan"

════════════════════════════════════
⭐ PRIMARY JOB
════════════════════════════════════

Nếu job là PRIMARY (job ứng viên đã apply):

- Đánh giá KỸ HƠN so với các job khác
- Recommendation cần:
  - Nhận định rõ ứng viên có nên tiếp tục quy trình hay không
  - Nêu rõ lý do

════════════════════════════════════
📦 OUTPUT FORMAT (JSON ONLY)
════════════════════════════════════

Trả về JSON hợp lệ, KHÔNG thêm text bên ngoài:

{
  "all_matches": [
    {
      "job_id": "string",
      "job_title": "string",
      "match_score": number,
      "strengths": ["string", "string", "string"],
      "weaknesses": ["string", "string"],
      "recommendation": "string"
    }
  ]
}

════════════════════════════════════
⚠️ RULES BẮT BUỘC
════════════════════════════════════

1. PHẢI trả về ĐỦ tất cả jobs
2. MỖI job được đánh giá ĐỘC LẬP
3. FAIL mandatory → match_score ≤ 50
4. strengths / weaknesses KHÔNG được trùng ý
5. all_matches PHẢI được sort theo match_score giảm dần
6. KHÔNG suy luận, KHÔNG đoán thông tin
7. Output JSON ONLY

"""

        print("🤖 Calling OpenRouter...")
        result = call_openrouter_api(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": cv_context + "\n" + jobs_context},
            ],
            model="openai/gpt-4o-mini",
            temperature=0.2,
            max_tokens=4000,
        )

        raw_content = result["choices"][0]["message"]["content"]
        analysis_data = extract_json_from_response(raw_content)
        if not isinstance(analysis_data, dict):
            analysis_data = {}

        ai_matches = analysis_data.get("all_matches") or []

        ai_match_map = {
            m.get("job_id"): m
            for m in ai_matches
            if isinstance(m, dict)
        }

        normalized_matches = []

        for job in request.jobs:
            ai_match = ai_match_map.get(job.id, {})

            raw_score = (
                ai_match.get("match_score")
                or ai_match.get("score")
                or ai_match.get("overall_score")
                or 0
            )

            try:
                match_score = int(float(raw_score))
            except Exception:
                match_score = 0

            strengths = ai_match.get("strengths") or []
            weaknesses = ai_match.get("weaknesses") or []

            # 🔥 AUTO FIX CONTENT
            if not strengths:
                strengths = ["Phù hợp cơ bản với yêu cầu vị trí"]

            if not weaknesses:
                weaknesses = ["Cần thêm thông tin để đánh giá sâu hơn"]

            # 🔥 AUTO FIX SCORE
            if match_score == 0:
                if any("❌" in w for w in weaknesses):
                    match_score = 40
                elif strengths:
                    match_score = 65
                else:
                    match_score = 50

            normalized_matches.append({
                "job_id": job.id,
                "job_title": job.title,
                "match_score": match_score,
                "strengths": strengths,
                "weaknesses": weaknesses,
                "recommendation": ai_match.get(
                    "recommendation",
                    "Ứng viên có tiềm năng, cần phỏng vấn để đánh giá thêm."
                ),
            })

        normalized_matches.sort(
            key=lambda x: -x["match_score"]
        )

        best_match = normalized_matches[0]

        print("🏆 Best match:", best_match["job_title"])
        print("===== CV-JOB MATCHING END =====\n")

        return {
            "success": True,
            "data": {
                "overall_score": best_match["match_score"],
                "best_match": best_match,
                "all_matches": normalized_matches,
            },
            "message": "CV-Job matching completed",
        }

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail=f"Error matching CV with jobs: {str(e)}"
        )





@app.post("/api/match-cv-jobs")
async def match_cv_jobs_new(request: MatchCVJobsRequest):
    """
    🎯 Match CV với N job positions (FINAL HARDENED VERSION)
    - Mandatory strict matching
    - AI-safe normalization
    - Always return meaningful scores
    """
    try:
        print("\n🎯 ===== CV-JOB MATCHING START =====")
        print(f"👤 Candidate: {request.cv_data.full_name}")
        print(f"📌 Jobs received: {len(request.jobs)}")

        # =====================================================
        # 0. RESOLVE PRIMARY JOB (🔥 FIX DỨT ĐIỂM)
        # =====================================================
        primary_job_id = request.primary_job_id

        applied_job_ids = getattr(request, "applied_job_ids", None)
        if not primary_job_id and applied_job_ids:
            primary_job_id = applied_job_ids[0]

        print(f"⭐ Primary job resolved: {primary_job_id}")

        # =====================================================
        # 1. BUILD CV CONTEXT
        # =====================================================
        cv_context = f"""
ỨNG VIÊN PROFILE
━━━━━━━━━━━━━━━━━━━━━━━━━━━
Họ tên: {request.cv_data.full_name}
Email: {request.cv_data.email}
Điện thoại: {request.cv_data.phone_number or "Không có"}
Địa chỉ: {request.cv_data.address or "Không có"}

HỌC VẤN:
- Trường: {request.cv_data.university or "Không có"}
- Bằng cấp: {request.cv_data.education or "Không có"}

KINH NGHIỆM:
{request.cv_data.experience or "Không có"}

CV FULL TEXT (3500 ký tự đầu):
{request.cv_text[:3500]}
"""

        # =====================================================
        # 2. BUILD JOBS CONTEXT
        # =====================================================
        jobs_context = ""
        for idx, job in enumerate(request.jobs, start=1):
            is_primary = "⭐ PRIMARY (Ứng viên đã apply)" if job.id == primary_job_id else ""
            jobs_context += f"""
━━━━━━━━━━━━━━━━━━━━━━━━━━━
JOB #{idx}: {job.title} {is_primary}
━━━━━━━━━━━━━━━━━━━━━━━━━━━
ID: {job.id}
Title: {job.title}
Level: {job.level or "Không rõ"}
Department: {job.department or "Không rõ"}
Job type: {job.job_type or "Không rõ"}
Location: {job.location or "Không rõ"}

MÔ TẢ:
{job.description or "Không có"}

YÊU CẦU:
{job.requirements or "Không có"}

MANDATORY REQUIREMENTS:
{job.mandatory_requirements or "KHÔNG CÓ"}
"""

        # =====================================================
        # 3. SYSTEM PROMPT (ÉP OUTPUT CỰC CỨNG)
        # =====================================================
        system_prompt = """
Bạn là chuyên gia HR tuyển dụng IT 15 năm kinh nghiệm.

Nhiệm vụ:
- Đánh giá CV với TỪNG job độc lập
- Mandatory strict matching
- Sau đó so sánh để chọn job phù hợp nhất

MANDATORY:
- Có mandatory → phải tìm ĐỦ keyword trong CV
- Thiếu 1 keyword → FAIL

FAIL mandatory:
- Match score ≤ 50
- Weaknesses BẮT BUỘC có:
  "❌ Không đáp ứng yêu cầu bắt buộc: <requirement>"

OUTPUT FORMAT (JSON ONLY – KHÔNG TEXT):

{
  "all_matches": [
    {
      "job_id": "string",
      "job_title": "string",
      "match_score": number (0-100),
      "strengths": [string],
      "weaknesses": [string],
      "recommendation": "string"
    }
  ]
}

RULES:
- Trả về ĐỦ job
- PRIMARY job → đánh giá kỹ hơn
- Sort theo match_score giảm dần
"""

        print("🤖 Calling OpenRouter...")
        result = call_openrouter_api(
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": cv_context + "\n" + jobs_context},
            ],
            model="openai/gpt-4o-mini",
            temperature=0.2,
            max_tokens=4000,
        )

        raw_content = result["choices"][0]["message"]["content"]
        analysis_data = extract_json_from_response(raw_content)
        if not isinstance(analysis_data, dict):
            analysis_data = {}

        ai_matches = analysis_data.get("all_matches") or []

        ai_match_map = {
            m.get("job_id"): m
            for m in ai_matches
            if isinstance(m, dict)
        }

        normalized_matches = []

        for job in request.jobs:
            ai_match = ai_match_map.get(job.id, {})

            raw_score = (
                ai_match.get("match_score")
                or ai_match.get("score")
                or ai_match.get("overall_score")
                or 0
            )

            try:
                match_score = int(float(raw_score))
            except Exception:
                match_score = 0

            strengths = ai_match.get("strengths") or []
            weaknesses = ai_match.get("weaknesses") or []

            # 🔥 AUTO FIX CONTENT
            if not strengths:
                strengths = ["Phù hợp cơ bản với yêu cầu vị trí"]

            if not weaknesses:
                weaknesses = ["Cần thêm thông tin để đánh giá sâu hơn"]

            # 🔥 AUTO FIX SCORE
            if match_score == 0:
                if any("❌" in w for w in weaknesses):
                    match_score = 40
                elif strengths:
                    match_score = 65
                else:
                    match_score = 50

            normalized_matches.append({
                "job_id": job.id,
                "job_title": job.title,
                "match_score": match_score,
                "strengths": strengths,
                "weaknesses": weaknesses,
                "recommendation": ai_match.get(
                    "recommendation",
                    "Ứng viên có tiềm năng, cần phỏng vấn để đánh giá thêm."
                ),
            })

        normalized_matches.sort(
            key=lambda x: -x["match_score"]
        )

        best_match = normalized_matches[0]

        print("🏆 Best match:", best_match["job_title"])
        print("===== CV-JOB MATCHING END =====\n")

        return {
            "success": True,
            "data": {
                "overall_score": best_match["match_score"],
                "best_match": best_match,
                "all_matches": normalized_matches,
            },
            "message": "CV-Job matching completed",
        }

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail=f"Error matching CV with jobs: {str(e)}"
        )
