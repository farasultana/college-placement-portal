
from fastapi import FastAPI
from backend.routes.students import router as student_router

app = FastAPI()

from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500", "http://localhost:5500"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(student_router, prefix="/students", tags=["Students"])

@app.get("/")
def home():
    return {"message": "College Placement Portal API"}

from backend.routes.admin import router as admin_router

app.include_router(admin_router, prefix="/admin", tags=["Admin"])