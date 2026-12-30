import asyncio
import logging
import os
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field

from speaker import Speaker, Unspeakable
from voices import LANGUAGES

MAX_TEXT_LENGTH = 240
MAX_BODY_BYTES = 4 * 1024
MAX_WAIT_SECONDS = 15

log = logging.getLogger("uvicorn.error")


@asynccontextmanager
async def lifespan(app: FastAPI):
    models = Path(os.environ.get("SPEECH_MODELS", "models"))
    with ThreadPoolExecutor(max_workers=1) as thread:
        app.state.thread = thread
        app.state.turn = asyncio.Lock()
        app.state.speaker = await asyncio.wrap_future(thread.submit(Speaker, models))
        yield


app = FastAPI(title="Fabula speech", version="1.0.0", lifespan=lifespan)


class SpeakRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    voice: Literal[*LANGUAGES]
    text: str = Field(min_length=1, max_length=MAX_TEXT_LENGTH)


class Wav(Response):
    media_type = "audio/wav"


@app.exception_handler(RequestValidationError)
async def refuse(_: Request, _error: RequestValidationError) -> JSONResponse:
    return JSONResponse({"detail": "Invalid request"}, 400)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post(
    "/speak",
    operation_id="speak",
    max_body_size=MAX_BODY_BYTES,
    response_class=Wav,
    responses={
        400: {"description": "Invalid request"},
        413: {"description": "The request is too long"},
        422: {"description": "A text without sounds"},
        503: {"description": "Busy, or the synthesis failed"},
    },
)
async def speak(body: SpeakRequest, request: Request) -> Wav:
    state = request.app.state
    try:
        async with asyncio.timeout(MAX_WAIT_SECONDS):
            await state.turn.acquire()
    except TimeoutError:
        raise HTTPException(503, "Busy") from None
    try:
        if await request.is_disconnected():
            raise HTTPException(503, "Abandoned")
        speech = asyncio.wrap_future(
            state.thread.submit(state.speaker.speak, body.voice, body.text)
        )
        await asyncio.wait([speech])
    finally:
        state.turn.release()

    error = speech.exception()
    if isinstance(error, Unspeakable):
        raise HTTPException(422, "Nothing to read")
    if error:
        log.error("Synthesis failed: %s", type(error).__name__)
        raise HTTPException(503, "Synthesis failed")
    return Wav(speech.result())
