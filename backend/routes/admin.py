from backend.email_service import send_job_notification
import pandas as pd
from io import BytesIO
from fastapi.responses import StreamingResponse

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

router = APIRouter()

# Predefined admin credentials
ADMIN_EMAIL = "admin@uohyd.ac.in"
ADMIN_PASSWORD = "Admin@123"

class AdminLogin(BaseModel):
    email: str
    password: str

@router.post("/login")
def admin_login(admin: AdminLogin):

    if admin.email == ADMIN_EMAIL and admin.password == ADMIN_PASSWORD:
        return {
            "message": "Admin login successful!",
            "name": "Admin",
            "role": "admin"
        }

    raise HTTPException(
        status_code=401,
        detail="Invalid admin email or password"
    )


from datetime import date
from typing import Literal
from backend.database import get_connection

class JobCreate(BaseModel):
    title: str
    company: str
    description: str
    job_type: Literal["Job", "Internship"]
    location: str
    deadline: date


@router.post("/jobs")
def add_job(job: JobCreate):

    if job.deadline < date.today():
        raise HTTPException(
            status_code=400,
            detail="Deadline cannot be in the past"
        )

    connection = get_connection()
    cursor = connection.cursor()

    try:
        query = """
        INSERT INTO jobs
        (title, company, description, job_type, location, deadline)
        VALUES (%s, %s, %s, %s, %s, %s)
        """

        cursor.execute(query, (
            job.title,
            job.company,
            job.description,
            job.job_type,
            job.location,
            job.deadline
        ))

        connection.commit()

        try:
            send_job_notification({
                "title": job.title,
                "company": job.company,
                "job_type": job.job_type,
                "location": job.location,
                "deadline": str(job.deadline)
            })

            return {
                "message": "Job added successfully! Email notifications sent."
            }

        except Exception as e:
            print("Email notification error:", e)

            return {
                "message": "Job added, but email notifications could not be sent."
            }

    finally:
        cursor.close()
        connection.close()





@router.get("/applicants")
def get_applicants():

    connection = get_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT
                j.id AS job_id,
                j.title,
                j.company,
                j.job_type,
                s.name,
                s.roll_number,
                s.email,
                a.applied_at
            FROM jobs j
            LEFT JOIN applications a ON j.id = a.job_id
            LEFT JOIN students s ON a.student_id = s.id
            ORDER BY j.created_at DESC, a.applied_at DESC
        """)

        return cursor.fetchall()

    finally:
        cursor.close()
        connection.close()


@router.get("/jobs/{job_id}/applicants/excel")
def download_applicants_excel(job_id: int):

    connection = get_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT
                s.name AS Name,
                s.roll_number AS Roll_Number,
                s.email AS Email,
                a.applied_at AS Applied_Date
            FROM applications a
            JOIN students s ON a.student_id = s.id
            WHERE a.job_id = %s
            ORDER BY a.applied_at DESC
        """, (job_id,))

        applicants = cursor.fetchall()

        df = pd.DataFrame(
            applicants,
            columns=["Name", "Roll_Number", "Email", "Applied_Date"]
        )

        output = BytesIO()
        df.to_excel(output, index=False, engine="openpyxl")
        output.seek(0)

        return StreamingResponse(
            output,
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            headers={
                "Content-Disposition":
                f"attachment; filename=applicants_job_{job_id}.xlsx"
            }
        )

    finally:
        cursor.close()
        connection.close()



class PlacedStudent(BaseModel):
    student_name: str
    roll_number: str
    company: str
    package: str
    placement_year: int


@router.post("/placed-students")
def add_placed_student(student: PlacedStudent):

    connection = get_connection()
    cursor = connection.cursor()

    try:
        cursor.execute("""
            INSERT INTO placed_students
            (student_name, roll_number, company, package, placement_year)
            VALUES (%s, %s, %s, %s, %s)
        """, (
            student.student_name,
            student.roll_number,
            student.company,
            student.package,
            student.placement_year
        ))

        connection.commit()

        return {"message": "Placed student added successfully!"}

    finally:
        cursor.close()
        connection.close()