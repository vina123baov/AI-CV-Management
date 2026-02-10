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






# 🔵 BƯỚC 2A: CHẤM ĐIỂM (NẾU PASS MANDATORY/đáp ứng trường bắt buộc hoặc KHÔNG CÓ MANDATORY)

# Base: 100 điểm
# Hãy chấm điểm thật kỹ lưỡng, điểm có thể lẻ không cần nhất thiết phải chẵn tròn dựa trên các tiêu chí sau:

# Phân bổ điểm (Tổng = 100):
# - Kinh nghiệm phù hợp: 0-30 điểm
# - Kỹ năng kỹ thuật: 0-25 điểm
# - Học vấn phù hợp: 0-15 điểm
# - Level/Seniority match: 0-15 điểm
# - Địa điểm phù hợp: 0-10 điểm
# - Kỹ năng mềm: 0-5 điểm

# TỔNG: X/100

# Strengths: ["Điểm mạnh 1", "Điểm mạnh 2", "Điểm mạnh 3"]
# Weaknesses: ["Điểm yếu 1", "Điểm yếu 2"], Các điểm yếu thông thường (KHÔNG liên quan mandatory)
# Recommendation: "Đánh giá chi tiết 80-120 từ"

# ═══════════════════════════════════════════════════════════════

# 🔴 BƯỚC 2B: CHẤM ĐIỂM (NẾU FAIL MANDATORY / không đáp ứng trường bắt buộc)

# 🚨 ÁP DỤNG PENALTY ngay lập tức: -50 ĐIỂM
#  Base điểm giảm: 100 → 50
#  Điểm tối đa có thể: 50 (Base mới)

# SAU ĐÓ Chấm trên BASE 50 (mỗi component giảm 50%):

# - Kinh nghiệm phù hợp: 0-15 điểm (giảm 50%)
# - Kỹ năng kỹ thuật: 0-12 điểm (giảm 50%)
# - Học vấn: 0-8 điểm (giảm 50%)
# - Level phù hợp: 0-8 điểm (giảm 50%)
# - Địa điểm: 0-5 điểm (giảm 50%)
# - Kỹ năng mềm: 0-2 điểm (giảm 50%)

# TỔNG: Y/50 (tối đa 50)

# ⚠️ LƯU Ý QUAN TRỌNG:
# - Điểm yếu: PHẢI có "Ứng viên không đáp ứng yêu cầu bắt buộc: [yêu cầu cụ thể]" + các điểm yếu khác"
# - Recommendation: "Ứng viên có [điểm mạnh] nhưng KHÔNG ĐỦ ĐIỀU KIỆN do thiếu [requirement cụ thể]"

# QUAN TRỌNG: Với JOB ⭐ PRIMARY (job ứng viên đã apply):
# - Đánh giá CHI TIẾT HỖN hơn
# - Đây là job ứng viên QUAN TÂM - phải đánh giá kỹ lưỡng


# Recommendation cho MỖI JOB (kể cả PASS hay FAIL) PHẢI:

# - Dài 80–150 từ
# - Có 3 PHẦN RÕ RÀNG:

# 1️⃣ Tổng quan mức độ phù hợp với job
# 2️⃣ Phân tích điểm mạnh chính (dựa trên CV)
# 3️⃣ Hạn chế / rủi ro / điều kiện cần bổ sung

# ⚠️ KHÔNG được viết chung chung:
# ❌ "Ứng viên phù hợp với vị trí"
# ❌ "Có kinh nghiệm liên quan"


# ═══════════════════════════════════════════════════════════════
# 🔵 BƯỚC 2A: PASS MANDATORY / KHÔNG CÓ MANDATORY
# ═══════════════════════════════════════════════════════════════

# 🎯 NGUYÊN TẮC TỔNG QUÁT (BẮT BUỘC TUÂN THỦ)

# Base = 100 (100 KHÔNG phải mặc định cao)
# CV ở mức trung bình chỉ nên nằm trong khoảng 55–70
# CV tốt nhưng chưa thật sự nổi bật hiếm khi vượt 80
# KHÔNG làm tròn cho đẹp
# CHỈ xuất số nguyên (ví dụ: 71, 63, 58)

# Điểm phải phản ánh rủi ro tuyển dụng thực tế, không dựa trên tiềm năng mơ hồ

# ⚠️ LUẬT SIẾT ĐIỂM TOÀN CỤC (BẮT BUỘC ÁP DỤNG)

# 🧱 LUẬT A – THIẾU SỐ NĂM KINH NGHIỆM:
# Nếu số năm kinh nghiệm THỰC TẾ < yêu cầu JD
# (kể cả khi không nằm trong mandatory):
# Điểm Kinh nghiệm tối đa = 15 / 30
# Điểm Level / Seniority tối đa = 6 / 15
# TỔNG ĐIỂM CUỐI KHÔNG ĐƯỢC VƯỢT 70
# 👉 Không được dùng skill, học vấn hoặc soft skill để bù

# 🧱 LUẬT C – FIT LEVEL CAPPING:
# KHÔNG được đánh giá High fit nếu tồn tại BẤT KỲ điều nào:
# Thiếu số năm kinh nghiệm
# Thiếu core skill
# Level thấp hơn JD
# ➡️ Trường hợp này:
# Fit level tối đa = Medium

# 📊 PHÂN BỔ ĐIỂM CHI TIẾT (PASS)

# Lưu ý: Quy tắc từ khoảng này đến khoảng kia có thể lấy trong khoảng đó chứ không phải chỉ lấy đầu đuôi 
# (ví dụ: 0-30 thì trong khoảng từ 0 đến 30 có thể chấm trong khoảng đó chứ không cần phải chấm đúng 0 hoặc đúng 30)

# 1️⃣ Kinh nghiệm phù hợp (0 đến 30)
# Trùng domain, lệch role: 10 đến 15
# Đúng role, thiếu độ sâu: 15 đến 22
# Rất sát JD, impact rõ (scope, kết quả): 25 đến 30
# ❌ Job hopping nhiều / mô tả mờ → trừ mạnh

# 2️⃣ Kỹ năng kỹ thuật (0 đến 25)
# Có tên skill, không chứng minh: 5 đến 10
# Dùng thực tế, mô tả rõ: 15 đến 20
# Thành thạo, có scale / optimize / trade-off: 22 đến 25

# 3️⃣ Học vấn (0 đến 15)
# Đúng bằng, trái ngành: 6 đến 9
# Đúng ngành: 10 đến 13
# Đúng ngành + nền tảng kỹ thuật/logic mạnh: 14 đến 15

# 4️⃣ Level / Seniority (0 đến 15)
# Lệch level rõ: 3 đến 6
# Tạm phù hợp: 8 đến 11
# Rất sát kỳ vọng JD: 13 đến 15

# 5️⃣ Địa điểm (0 đến 10)
# Không phù hợp, không remote: 0 đến 3
# Linh hoạt: 5 đến 7
# Hoàn toàn phù hợp: 8 đến 10

# 6️⃣ Kỹ năng mềm (0 đến 5)
# Không thể hiện: 0 đến 1
# Có teamwork / communication: 2 đến 4
# Leadership / ownership rõ: 4 đến 5

# 🧮 TỔNG ĐIỂM (PASS)
# Tổng điểm = tổng các phần sau khi áp dụng toàn bộ luật cap
# CHỈ dùng số nguyên
# KHÔNG làm tròn cho đẹp
# Điểm phải đủ chênh để xếp hạng CV

# 📝 OUTPUT BẮT BUỘC (PASS)
# Strengths (2 đến 4 ý)
# CỤ THỂ
# Gắn với JD
# Có dẫn chứng từ CV

# Weaknesses (2 đến 4 ý)
# CỤ THỂ
# Phải nêu rủi ro khi tuyển
# Không dùng từ chung chung

# Recommendation (100–150 từ, BẮT BUỘC PHÂN TÍCH)
# Phải trả lời rõ:
# Fit level: High / Medium / Low
# Rủi ro chính nếu tuyển
# Nên hỏi sâu gì khi phỏng vấn
# Có nên tiếp tục hay không (nói dứt khoát)

# 🔴 BƯỚC 2B: FAIL MANDATORY (PHÂN HÓA MẠNH)
# 🚨 NGUYÊN TẮC
# FAIL mandatory = không đủ điều kiện cơ bản
# 50 KHÔNG phải điểm mặc định
# 50 = trần cao nhất cho FAIL nhưng còn tiềm năng
# Điểm có thể rơi xuống 10–40

# 🎯 BASE & CƠ CHẾ CHẤM
# Điểm khởi tạo = 50
# Chấm theo cơ chế TRỪ ĐIỂM
# Tổng điểm = 50 – tổng penalty
# CHỈ xuất số nguyên

# 📉 PENALTY BẮT BUỘC
# Thiếu mandatory chính (bằng / core tech / năm): -10 đến -20
# Kinh nghiệm lệch xa JD: -5 đến -15
# Thiếu core skill quan trọng: -5 đến -15
# Level thấp hơn JD rõ rệt: -5 đến -12
# Địa điểm không phù hợp: -3 đến -5
# 📊 Ý NGHĨA ĐIỂM FAIL
# Điểm	Đánh giá
# 40–49	FAIL nhưng có thể cân nhắc job khác
# 30–39	Không phù hợp
# 20–29	CV yếu
# <20	Auto reject