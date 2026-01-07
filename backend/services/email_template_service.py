from database.supabase import supabase

def get_email_template_by_name(name: str):
    res = supabase.table("cv_email_templates") \
        .select("*") \
        .eq("name", name) \
        .eq("is_active", True) \
        .single() \
        .execute()

    if not res.data:
        raise Exception("Email template not found")

    return res.data

def get_default_email_template(category_id: str, action: str):
    res = (
        supabase
        .table("cv_email_templates")
        .select("*")
        .eq("category_id", category_id)
        .eq("action", action)
        .eq("is_default", True)
        .eq("is_active", True)
        .single()
        .execute()
    )

    if not res.data:
        raise Exception("Default email template not found")

    return res.data

def validate_template_variables(template_vars: list, data: dict):
    missing = [v for v in template_vars if v not in data]
    if missing:
        raise Exception(f"Missing template variables: {missing}")


def render_template(body: str, data: dict):
    for key, value in data.items():
        body = body.replace(f"{{{{{key}}}}}", str(value))
    return body
