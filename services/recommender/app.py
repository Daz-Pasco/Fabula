import secrets
from collections.abc import Callable, Coroutine
from contextlib import asynccontextmanager
from typing import Annotated, Any

from fastapi import (
    APIRouter,
    Depends,
    FastAPI,
    HTTPException,
    Request,
    Response,
    Security,
)
from fastapi.routing import APIRoute
from fastapi.security import APIKeyHeader

from catalog import read_catalog
from content_index import read_index
from protocol import Health, RankRequest, RankResponse
from serving import Recommender, configured_method
from settings import Settings

MAX_BODY_BYTES = 4 * 1024 * 1024


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = Settings()
    index = read_index(settings.index_path, read_catalog())
    app.state.secret = settings.secret.get_secret_value().encode()
    app.state.recommender = Recommender(index, configured_method(settings, index))
    yield


app = FastAPI(title="Fabula recommender", version="4.0.0", lifespan=lifespan)
service_key = APIKeyHeader(name="x-service-key", auto_error=False)


class ProtectedRoute(APIRoute):
    def get_route_handler(self) -> Callable[[Request], Coroutine[Any, Any, Response]]:
        handle = super().get_route_handler()

        async def handle_with_key(request: Request) -> Response:
            value = await service_key(request)
            if not value or not secrets.compare_digest(
                value.encode("latin-1"), request.app.state.secret
            ):
                raise HTTPException(401, "Unauthorized")
            return await handle(request)

        return handle_with_key


def current_recommender(request: Request) -> Recommender:
    return request.app.state.recommender


type CurrentRecommender = Annotated[Recommender, Depends(current_recommender)]


@app.get("/health")
def health(recommender: CurrentRecommender) -> Health:
    return recommender.identity


protected = APIRouter(route_class=ProtectedRoute, dependencies=[Security(service_key)])


@protected.post(
    "/v1/rank",
    operation_id="rank",
    max_body_size=MAX_BODY_BYTES,
    responses={
        401: {"description": "Missing or invalid service key"},
        409: {"description": "The caller knows another catalog"},
        413: {"description": "The request is too long"},
    },
)
def rank(request: RankRequest, recommender: CurrentRecommender) -> RankResponse:
    if request.catalogVersion != recommender.identity.catalogVersion:
        raise HTTPException(409, "Another catalog version is in service")
    return recommender.rank(request)


app.include_router(protected)
