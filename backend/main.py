from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import contributions, campaigns, expenditures, mpesa

app = FastAPI(
    title="Digital Harambee API",
    description="Transparent community fundraising platform for the Kenyan context.",
    version="0.1.0",
)

# CORS — allow Next.js dev server and production frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "https://harambee.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(campaigns.router)
app.include_router(contributions.router)
app.include_router(expenditures.router)
app.include_router(mpesa.router)


@app.get("/", tags=["health"])
def health_check():
    return {"status": "ok", "project": "Digital Harambee"}
