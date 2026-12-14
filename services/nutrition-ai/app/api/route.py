
import json

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.dataset import DatasetImage, DatasetAnnotation
from app.services.image_storage import save_image


router = APIRouter()

VALID_IMAGE_TYPES = {
    "commercial_food",
    "homemade_food",
    "ingredient",
    "dog_profile",
}

VALID_FOOD_CATEGORIES = {
    "dry_food",
    "wet_food",
    "treat",
    "homemade",
    "unknown",
}


def image_response(image):
    return {
        "id": image.id,
        "original_filename": image.original_filename,
        "image_type": image.image_type,
        "food_category": image.food_category,
        "width": image.width,
        "height": image.height,
        "file_size": image.file_size,
        "status": image.status,
        "created_at": image.created_at,
    }


@router.post("/dataset/images", status_code=201)
async def upload_dataset_image(
    file: UploadFile = File(...),
    image_type: str = Form(...),
    food_category: str | None = Form(None),
    source: str | None = Form(None),
    consent_confirmed: bool = Form(False),
    db: Session = Depends(get_db),
):
    if image_type not in VALID_IMAGE_TYPES:
        raise HTTPException(400, "Invalid image_type.")

    if food_category and food_category not in VALID_FOOD_CATEGORIES:
        raise HTTPException(400, "Invalid food_category.")

    if image_type == "homemade_food" and food_category is None:
        food_category = "homemade"

    saved = await save_image(file)

    try:
        existing = db.scalar(
            select(DatasetImage).where(
                DatasetImage.sha256 == saved["sha256"]
            )
        )

        if existing:
            saved["absolute_path"].unlink(missing_ok=True)
            raise HTTPException(409, "Duplicate image.")

        record = DatasetImage(
            original_filename=saved["original_filename"],
            stored_filename=saved["stored_filename"],
            storage_path=saved["storage_path"],
            content_type=saved["content_type"],
            file_size=saved["file_size"],
            sha256=saved["sha256"],
            image_type=image_type,
            food_category=food_category,
            width=saved["width"],
            height=saved["height"],
            source=source,
            consent_confirmed=consent_confirmed,
            status="pending",
        )

        db.add(record)
        db.commit()
        db.refresh(record)

        return image_response(record)

    except HTTPException:
        raise
    except Exception:
        db.rollback()
        saved["absolute_path"].unlink(missing_ok=True)
        raise


@router.get("/dataset/images")
def list_dataset_images(
    image_type: str | None = None,
    status: str | None = None,
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db),
):
    if not 1 <= limit <= 100:
        raise HTTPException(400, "Limit must be between 1 and 100.")

    if offset < 0:
        raise HTTPException(400, "Offset cannot be negative.")

    query = select(DatasetImage).order_by(
        DatasetImage.created_at.desc()
    )

    if image_type:
        query = query.where(DatasetImage.image_type == image_type)

    if status:
        query = query.where(DatasetImage.status == status)

    records = db.scalars(
        query.offset(offset).limit(limit)
    ).all()

    return {
        "items": [image_response(item) for item in records],
        "limit": limit,
        "offset": offset,
    }


@router.post(
    "/dataset/images/{image_id}/annotations",
    status_code=201,
)
def create_annotation(
    image_id: str,
    label_type: str = Form(...),
    payload: str = Form(...),
    annotator: str = Form(...),
    notes: str | None = Form(None),
    db: Session = Depends(get_db),
):
    try:
        annotation_payload = json.loads(payload)
    except json.JSONDecodeError:
        raise HTTPException(400, "Invalid annotation JSON.")

    if not isinstance(annotation_payload, dict):
        raise HTTPException(400, "Payload must be a JSON object.")

    image = db.get(DatasetImage, image_id)

    if not image:
        raise HTTPException(404, "Image not found.")

    latest = db.scalar(
        select(DatasetAnnotation)
        .where(
            DatasetAnnotation.image_id == image_id,
            DatasetAnnotation.label_type == label_type,
        )
        .order_by(DatasetAnnotation.version.desc())
    )

    version = latest.version + 1 if latest else 1

    annotation = DatasetAnnotation(
        image_id=image_id,
        label_type=label_type,
        payload=annotation_payload,
        annotator=annotator,
        version=version,
        notes=notes,
    )

    db.add(annotation)
    image.status = "annotated"
    db.commit()
    db.refresh(annotation)

    return {
        "id": annotation.id,
        "image_id": annotation.image_id,
        "label_type": annotation.label_type,
        "payload": annotation.payload,
        "version": annotation.version,
    }
