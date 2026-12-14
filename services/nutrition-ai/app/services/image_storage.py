
import hashlib
import uuid
from datetime import datetime, timezone
from pathlib import Path
from io import BytesIO

from PIL import Image, UnidentifiedImageError
from fastapi import HTTPException, UploadFile

from app.core.config import settings


ALLOWED_FORMATS = {
    "JPEG": ".jpg",
    "PNG": ".png",
    "WEBP": ".webp",
}


async def save_image(upload: UploadFile):
    max_bytes = settings.max_image_size_mb * 1024 * 1024
    contents = await upload.read(max_bytes + 1)

    if not contents:
        raise HTTPException(400, "Uploaded image is empty.")

    if len(contents) > max_bytes:
        raise HTTPException(413, "Image exceeds maximum upload size.")

    try:
        image = Image.open(BytesIO(contents))
        image.verify()

        image = Image.open(BytesIO(contents))
        image_format = image.format

        if image_format not in ALLOWED_FORMATS:
            raise HTTPException(415, "Unsupported image format.")

        width, height = image.size

        if width < 32 or height < 32:
            raise HTTPException(400, "Image dimensions are too small.")

    except UnidentifiedImageError:
        raise HTTPException(415, "Invalid image file.")
    except OSError:
        raise HTTPException(400, "Unable to read image.")

    extension = ALLOWED_FORMATS[image_format]
    stored_filename = f"{uuid.uuid4()}{extension}"

    relative_path = (
        Path(datetime.now(timezone.utc).strftime("%Y/%m"))
        / stored_filename
    )

    destination = Path(settings.storage_dir) / relative_path
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(contents)

    return {
        "original_filename": (upload.filename or "image")[:255],
        "stored_filename": stored_filename,
        "storage_path": str(relative_path),
        "content_type": f"image/{image_format.lower()}",
        "file_size": len(contents),
        "sha256": hashlib.sha256(contents).hexdigest(),
        "width": width,
        "height": height,
        "absolute_path": destination,
    }
