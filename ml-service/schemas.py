
from pydantic import BaseModel, ConfigDict, Field


class PredictionInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    StudyHours: float = Field(ge=5, le=44)
    Attendance: float = Field(ge=0, le=100)

    Resources: int = Field(ge=0, le=2)
    Extracurricular: int = Field(ge=0, le=1)
    Motivation: int = Field(ge=0, le=2)
    Internet: int = Field(ge=0, le=1)
    Gender: int = Field(ge=0, le=1)
    Age: int = Field(ge=18, le=29)
    LearningStyle: int = Field(ge=0, le=3)
    OnlineCourses: int = Field(ge=0, le=20)
    Discussions: int = Field(ge=0, le=1)
    AssignmentCompletion: float = Field(ge=0, le=100)
    EduTech: int = Field(ge=0, le=1)
    StressLevel: int = Field(ge=0, le=2)
