
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, EmailStr
from pwdlib import PasswordHash

from backend.database import get_connection

router = APIRouter()
password_hash = PasswordHash.recommended()


class StudentRegister(BaseModel):
    name: str
    roll_number: str
    email: EmailStr
    password: str


@router.post("/register")
def register_student(student: StudentRegister):

    if not student.email.endswith("@uohyd.ac.in"):
        raise HTTPException(
            status_code=400,
            detail="Use your university email"
        )

    if len(student.password) < 8:
        raise HTTPException(
            status_code=400,
            detail="Password must contain at least 8 characters"
        )

    hashed_password = password_hash.hash(student.password)

    connection = get_connection()
    cursor = connection.cursor()

    try:
        query = """
        INSERT INTO students
        (name, roll_number, email, password_hash)
        VALUES (%s, %s, %s, %s)
        """

        cursor.execute(query, (
            student.name,
            student.roll_number,
            student.email,
            hashed_password
        ))

        connection.commit()

        return {"message": "Registration successful!"}

    except Exception as e:
        connection.rollback()
        if getattr(e, "errno", None) == 1062:
            raise HTTPException(
                status_code=409,
                detail="Email or roll number already registered"
            )
        raise HTTPException(status_code=500, detail="Registration failed")

    finally:
        cursor.close()
        connection.close()


# login endpoints
class StudentLogin(BaseModel):
    email: EmailStr
    password: str


@router.post("/login")
def login_student(student: StudentLogin):
    connection = get_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute(
            "SELECT * FROM students WHERE email = %s",
            (student.email,)
        )
        user = cursor.fetchone()

        if not user:
            raise HTTPException(status_code=401, detail="Invalid email or password")

        if not password_hash.verify(student.password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid email or password")

        return {
            "message": "Login successful!",
            "student_id": user["id"],
            "name": user["name"],
            "role": "student"
        }

    finally:
        cursor.close()
        connection.close()




@router.get("/jobs")
def get_available_jobs():

    connection = get_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT * FROM jobs
            WHERE deadline >= CURDATE()
            ORDER BY created_at DESC
        """)

        jobs = cursor.fetchall()
        return jobs

    finally:
        cursor.close()
        connection.close()


from fastapi import HTTPException

@router.post("/jobs/{job_id}/apply")
def apply_for_job(job_id: int, student_id: int):

    connection = get_connection()
    cursor = connection.cursor()

    try:
        # Check whether student exists
        cursor.execute(
            "SELECT id FROM students WHERE id = %s",
            (student_id,)
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Student not found")

        # Check whether job exists and is active
        cursor.execute(
            "SELECT id FROM jobs WHERE id = %s AND deadline >= CURDATE()",
            (job_id,)
        )
        if not cursor.fetchone():
            raise HTTPException(status_code=404, detail="Job not found or expired")

        # Save application
        cursor.execute("""
            INSERT INTO applications (student_id, job_id)
            VALUES (%s, %s)
        """, (student_id, job_id))

        connection.commit()

        return {"message": "Application submitted successfully!"}

    except Exception as e:
        connection.rollback()
        if getattr(e, "errno", None) == 1062:
            raise HTTPException(status_code=409, detail="Already applied")
        raise

    finally:
        cursor.close()
        connection.close()



@router.get("/my-applications/{student_id}")
def get_my_applications(student_id: int):

    connection = get_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        query = """
            SELECT
                a.id AS application_id,
                j.title,
                j.company,
                j.job_type,
                a.applied_at
            FROM applications a
            JOIN jobs j ON a.job_id = j.id
            WHERE a.student_id = %s
            ORDER BY a.applied_at DESC
        """

        cursor.execute(query, (student_id,))
        return cursor.fetchall()

    finally:
        cursor.close()
        connection.close()



@router.get("/placed-students")
def get_placed_students():

    connection = get_connection()
    cursor = connection.cursor(dictionary=True)

    try:
        cursor.execute("""
            SELECT student_name, roll_number, company, package, placement_year
            FROM placed_students
            ORDER BY placement_year DESC
        """)

        return cursor.fetchall()

    finally:
        cursor.close()
        connection.close()

