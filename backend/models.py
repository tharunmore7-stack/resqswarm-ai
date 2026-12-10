"""Pydantic data models for ResQSwarm AI API and agent swarm."""

from __future__ import annotations

from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


SupplyCategory = Literal["food", "water", "medicine", "emergency_kits"]
PriorityLevel = Literal["HIGH", "MEDIUM", "LOW"]
DeliveryStatus = Literal["Queued", "Dispatched", "In Transit", "Delivered", "Delayed"]


class SupplyBundle(BaseModel):
    food: int = Field(default=0, ge=0, description="Number of food ration packs")
    water: int = Field(default=0, ge=0, description="Number of 10L purified water cans")
    medicine: int = Field(default=0, ge=0, description="Number of medical/trauma kits")
    emergency_kits: int = Field(default=0, ge=0, description="Number of shelter & thermal kits")


class EmergencyRequestCreate(BaseModel):
    scenario_id: Optional[str] = Field(default=None, description="Optional sample scenario ID")
    disaster_type: str = Field(..., min_length=2, max_length=60)
    location_name: str = Field(..., min_length=2, max_length=150)
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)
    affected_people: int = Field(..., ge=1, le=1000000)
    notes: str = Field(default="", max_length=1000)
    requested_supplies: SupplyBundle


class InventoryUpdate(BaseModel):
    quantity: int = Field(..., ge=0, le=1000000)


class DeliveryStatusUpdate(BaseModel):
    status: DeliveryStatus


class AgentResultBase(BaseModel):
    agent_name: str
    mode: Literal["gemini", "demo"]
    summary: str
    details: dict[str, Any] = Field(default_factory=dict)


class SwarmExecutionResponse(BaseModel):
    request: dict[str, Any]
    delivery: Optional[dict[str, Any]]
    agents: dict[str, Any]
    inventory: list[dict[str, Any]]
    ai_mode: Literal["gemini", "demo"]
