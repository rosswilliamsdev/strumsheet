from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel
from typing import Optional
import uvicorn
from export import generate_export

app = FastAPI(title="StrumSheet")
app.mount("/static", StaticFiles(directory="static"), name="static")


class Cell(BaseModel):
    state: str  # rest | down | up | mute


class Measure(BaseModel):
    cells: list[str]


class Pattern(BaseModel):
    label: Optional[str] = ""
    subdiv: str
    measures: list[list[str]]


class ExportRequest(BaseModel):
    title: Optional[str] = ""
    patterns: list[Pattern]
    format: str  # png | jpeg | pdf


@app.get("/")
def index():
    return FileResponse("static/index.html")


@app.post("/export")
async def export(req: ExportRequest):
    fmt = req.format.lower()
    if fmt not in ("png", "jpeg", "pdf"):
        raise HTTPException(400, "Invalid format")

    data = await generate_export(req.title, req.patterns, fmt)

    media_types = {
        "png": "image/png",
        "jpeg": "image/jpeg",
        "pdf": "application/pdf",
    }
    ext = fmt
    filename = (req.title or "strumsheet").replace(" ", "_").lower()

    return Response(
        content=data,
        media_type=media_types[fmt],
        headers={"Content-Disposition": f'attachment; filename="{filename}.{ext}"'},
    )


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
