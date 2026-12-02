# Preview-only bridge: forwards /api/* to the Next.js API routes on port 3000.
import httpx
from fastapi import FastAPI, Request, Response

app = FastAPI()
client = httpx.AsyncClient(base_url="http://127.0.0.1:3000", timeout=120)


@app.api_route("/api/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def forward(path: str, request: Request):
    headers = {k: v for k, v in request.headers.items() if k.lower() not in ("host", "content-length")}
    upstream = await client.request(request.method, f"/api/{path}", params=request.query_params,
                                    content=await request.body(), headers=headers)
    skip = ("content-encoding", "transfer-encoding", "content-length", "connection")
    return Response(upstream.content, upstream.status_code,
                    headers={k: v for k, v in upstream.headers.items() if k.lower() not in skip})
