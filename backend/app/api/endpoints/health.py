from fastapi import APIRouter

router = APIRouter()


@router.get("/health", tags=["system"])
async def health_check():
    """
    Health check endpoint for verification of the service running state.
    """
    return {"status": "healthy"}
