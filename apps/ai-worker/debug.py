import debugpy
import sys
import os

# Inicializar debugpy
debugpy.listen(("127.0.0.1", 5678))
print("Debugger listening on port 5678...")
debugpy.wait_for_client()

# Luego iniciar uvicorn
import uvicorn
from app.main import app

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8009, reload=True)