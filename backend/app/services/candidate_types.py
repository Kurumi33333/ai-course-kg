from typing import TypeVar

from app.models.extraction import ExtractionCandidateNode, ExtractionCandidateRelation

CandidateModel = TypeVar("CandidateModel", ExtractionCandidateNode, ExtractionCandidateRelation)
