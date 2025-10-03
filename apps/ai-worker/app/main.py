from fastapi import FastAPI
from datetime import datetime
from app.config import PORT

app = FastAPI(title="AI Worker Service", version="1.0.0")


@app.get("/health")
async def health_check():
    return {"status": "ok", "timestamp": datetime.utcnow().isoformat()}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=PORT)
