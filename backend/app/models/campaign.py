"""
SQLAlchemy models for Digital Harambee.
Tables: campaigns, contributions, expenditures
"""

import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import DeclarativeBase, relationship


class Base(DeclarativeBase):
    pass


class Campaign(Base):
    __tablename__ = "campaigns"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String(255), nullable=False)
    description = Column(Text)
    target_amount = Column(Numeric(12, 2), nullable=False)
    current_amount = Column(Numeric(12, 2), default=0)
    category = Column(String(100))  # e.g. medical, wedding, education
    status = Column(String(20), default="active")  # active | closed
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    contributions = relationship(
        "Contribution", back_populates="campaign", cascade="all, delete-orphan"
    )
    expenditures = relationship(
        "Expenditure", back_populates="campaign", cascade="all, delete-orphan"
    )


class Contribution(Base):
    __tablename__ = "contributions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    campaign_id = Column(UUID(as_uuid=True), ForeignKey("campaigns.id"), nullable=False)
    amount = Column(Numeric(12, 2), nullable=False)
    contributor_name = Column(String(255))
    phone = Column(String(20))
    mpesa_code = Column(String(20), unique=True, nullable=False)
    sms_type = Column(String(20))  # received | buygoods | paybill
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    campaign = relationship("Campaign", back_populates="contributions")


class Expenditure(Base):
    __tablename__ = "expenditures"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    campaign_id = Column(UUID(as_uuid=True), ForeignKey("campaigns.id"), nullable=False)
    amount = Column(Numeric(12, 2), nullable=False)
    description = Column(Text)
    receipt_url = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    campaign = relationship("Campaign", back_populates="expenditures")
