
import os
import smtplib
from email.message import EmailMessage
from dotenv import load_dotenv

from backend.database import get_connection

load_dotenv()

def send_job_notification(job):

    connection = get_connection()
    cursor = connection.cursor()

    try:
        cursor.execute("SELECT email FROM students")
        students = cursor.fetchall()

        for student in students:
            email = student[0]

            message = EmailMessage()
            message["Subject"] = f"New Job Opportunity: {job['title']}"
            message["From"] = os.getenv("SENDER_EMAIL")
            message["To"] = email

            message.set_content(f"""
Hello Student,

A new job opportunity has been posted!

Job Title: {job['title']}
Company: {job['company']}
Job Type: {job['job_type']}
Location: {job['location']}
Deadline: {job['deadline']}

Please log in to the College Placement Portal to apply.

Regards,
College Placement Portal
""")

            with smtplib.SMTP(
                os.getenv("BREVO_SMTP_SERVER"),
                int(os.getenv("BREVO_SMTP_PORT"))
            ) as server:

                server.starttls()
                server.login(
                    os.getenv("BREVO_SMTP_LOGIN"),
                    os.getenv("BREVO_SMTP_KEY")
                )
                server.send_message(message)

    finally:
        cursor.close()
        connection.close()