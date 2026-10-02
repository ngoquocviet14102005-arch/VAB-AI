#!/usr/bin/env python3
"""
VAB Intelligence — Custom Presidio Recognizers for Vietnamese Banking PII
Phase 4.8D

Defines deterministic Presidio recognizers for:
- Vietnamese CCCD (12 digits) / CMND (9 digits)
- Vietnamese phone numbers (mobile prefixes 03, 05, 07, 08, 09, +84, standard delimiters)
- Vietnamese tax identification numbers (MST - 10 digits / 13 digits)
- Vietnamese bank account numbers (8-16 digits with required account context)
- Payment card / PAN numbers (Napas, Visa, Mastercard)

Prevents false positives on:
- Currency amounts (e.g. 500,000,000 VND)
- Dates (e.g. 17/04/2023, 2026-01-01)
- Policy / Resolution numbers (e.g. QD-1234/NHNN)
- Document numbers (e.g. 45678912)
"""

import re
from typing import List, Optional

from presidio_analyzer import (
    AnalyzerEngine,
    Pattern,
    PatternRecognizer,
    RecognizerResult,
)
from presidio_analyzer.nlp_engine import NlpArtifacts
from presidio_anonymizer import AnonymizerEngine
from presidio_anonymizer.entities import OperatorConfig


class VietnameseCccdRecognizer(PatternRecognizer):
    """Recognizes Vietnamese CCCD (12 digits) and CMND (9 digits with context)."""

    def __init__(self):
        patterns = [
            Pattern("vn_cccd_12", r"\b0[0-9]{11}\b", 0.85),
            Pattern("vn_cmnd_9", r"\b[0-9]{9}\b", 0.4),
        ]
        super().__init__(
            supported_entity="VN_CCCD",
            patterns=patterns,
            name="VietnameseCccdRecognizer",
        )
        self.context_regex = re.compile(
            r"(?:cccd|căn\s*cước|can\s*cuoc|cmnd|chứng\s*minh|chung\s*minh|"
            r"định\s*danh|dinh\s*danh|so\s*dinh\s*danh|số\s*định\s*danh|"
            r"national\s*id|id\s*card)",
            re.IGNORECASE,
        )

    def analyze(
        self,
        text: str,
        entities: List[str],
        nlp_artifacts: Optional[NlpArtifacts] = None,
    ) -> List[RecognizerResult]:
        results = super().analyze(text, entities, nlp_artifacts)
        final_results = []
        for res in results:
            window_start = max(0, res.start - 40)
            window_end = min(len(text), res.end + 40)
            surrounding = text[window_start:window_end]
            has_context = bool(self.context_regex.search(surrounding))
            matched_len = res.end - res.start
            if matched_len == 12:
                res.score = 1.0 if has_context else 0.85
                final_results.append(res)
            elif matched_len == 9 and has_context:
                res.score = 0.95
                final_results.append(res)
        return final_results


class VietnamesePhoneRecognizer(PatternRecognizer):
    """
    Recognizes Vietnamese phone numbers with 10 digits starting with 03, 05, 07, 08, 09 or +84.
    Supports formats: 0912.345.678, 0912 345 678, 0912-345-678, 091 234 5678, 0987654321, +84...
    """

    def __init__(self):
        pattern = Pattern(
            "vn_phone",
            r"(?:\+84[\s.-]?|\b0)(?:"
            r"[35789][0-9]{2}[\s.-]?[0-9]{3}[\s.-]?[0-9]{3}|"
            r"[35789][0-9][\s.-]?[0-9]{3}[\s.-]?[0-9]{4}|"
            r"[35789][0-9]{8}"
            r")\b",
            0.85,
        )
        super().__init__(
            supported_entity="VN_PHONE",
            patterns=[pattern],
            name="VietnamesePhoneRecognizer",
        )
        self.context_regex = re.compile(
            r"(?:sđt|sdt|điện\s*thoại|dien\s*thoai|thoại|thoai|phone|tel|mobile|hotline|liên\s*hệ|lien\s*he)",
            re.IGNORECASE,
        )

    def analyze(
        self,
        text: str,
        entities: List[str],
        nlp_artifacts: Optional[NlpArtifacts] = None,
    ) -> List[RecognizerResult]:
        results = super().analyze(text, entities, nlp_artifacts)
        for res in results:
            window_start = max(0, res.start - 40)
            window_end = min(len(text), res.end + 40)
            surrounding = text[window_start:window_end]
            if self.context_regex.search(surrounding):
                res.score = 1.0
        return results


class VietnameseBankAccountRecognizer(PatternRecognizer):
    """
    Recognizes Vietnamese bank accounts (8-16 digits).
    Requires explicit account context (STK, số tài khoản, account number)
    to avoid false positives on monetary sums, dates, or document numbers.
    """

    def __init__(self):
        pattern = Pattern("vn_bank_acc", r"\b[0-9]{8,16}\b", 0.4)
        super().__init__(
            supported_entity="VN_BANK_ACCOUNT",
            patterns=[pattern],
            name="VietnameseBankAccountRecognizer",
        )
        self.context_regex = re.compile(
            r"(?:stk|số\s*tài\s*khoản|so\s*tai\s*khoan|tài\s*khoản|tai\s*khoan|"
            r"tài\s*khoản\s*ngân\s*hàng|tai\s*khoan\s*ngan\s*hang|"
            r"số\s*tk|so\s*tk|account\s*number|bank\s*account|acc\s*no|account\s*no)",
            re.IGNORECASE,
        )

    def analyze(
        self,
        text: str,
        entities: List[str],
        nlp_artifacts: Optional[NlpArtifacts] = None,
    ) -> List[RecognizerResult]:
        results = super().analyze(text, entities, nlp_artifacts)
        final_results = []
        for res in results:
            preceding_window = text[max(0, res.start - 25):res.start].lower()
            if re.search(r"(?:cccd|căn\s*cước|can\s*cuoc|cmnd|chứng\s*minh|chung\s*minh)", preceding_window):
                continue

            window_start = max(0, res.start - 40)
            window_end = min(len(text), res.end + 40)
            surrounding = text[window_start:window_end]
            if self.context_regex.search(surrounding):
                res.score = 0.95
                final_results.append(res)
        return final_results


class VietnameseTaxIdRecognizer(PatternRecognizer):
    """
    Recognizes Vietnamese Tax ID / Mã số thuế (10 digits for enterprise/individual,
    13 digits / 10-3 digits for branches).
    Requires context for 10-digit numbers to avoid false positives.
    """

    def __init__(self):
        patterns = [
            Pattern("vn_tax_10", r"\b[0-9]{10}\b", 0.4),
            Pattern("vn_tax_13", r"\b[0-9]{10}-[0-9]{3}\b", 0.85),
            Pattern("vn_tax_13_raw", r"\b[0-9]{13}\b", 0.4),
        ]
        super().__init__(
            supported_entity="VN_TAX_ID",
            patterns=patterns,
            name="VietnameseTaxIdRecognizer",
        )
        self.context_regex = re.compile(
            r"(?:mst|mã\s*số\s*thuế|ma\s*so\s*thue|số\s*thuế|so\s*thue|"
            r"tax\s*id|tax\s*code|tin\b)",
            re.IGNORECASE,
        )

    def analyze(
        self,
        text: str,
        entities: List[str],
        nlp_artifacts: Optional[NlpArtifacts] = None,
    ) -> List[RecognizerResult]:
        results = super().analyze(text, entities, nlp_artifacts)
        final_results = []
        for res in results:
            matched_text = text[res.start:res.end]
            if "-" in matched_text:
                res.score = 0.95
                final_results.append(res)
            else:
                window_start = max(0, res.start - 40)
                window_end = min(len(text), res.end + 40)
                surrounding = text[window_start:window_end]
                if self.context_regex.search(surrounding):
                    res.score = 0.95
                    final_results.append(res)
        return final_results


class CardRecognizer(PatternRecognizer):
    """
    Recognizes payment cards (Napas 9704..., Visa 4..., Mastercard 51-55..., etc.).
    """

    def __init__(self):
        patterns = [
            Pattern(
                "card_16",
                r"\b(?:9704|4[0-9]{3}|5[1-5][0-9]{2}|6[0-9]{3})[\s-]?[0-9]{4}[\s-]?[0-9]{4}[\s-]?[0-9]{4}\b",
                0.85,
            ),
        ]
        super().__init__(
            supported_entity="CREDIT_CARD",
            patterns=patterns,
            name="CardRecognizer",
        )
        self.context_regex = re.compile(
            r"(?:thẻ|the|card|napas|visa|mastercard|số\s*thẻ|so\s*the)",
            re.IGNORECASE,
        )

    def analyze(
        self,
        text: str,
        entities: List[str],
        nlp_artifacts: Optional[NlpArtifacts] = None,
    ) -> List[RecognizerResult]:
        results = super().analyze(text, entities, nlp_artifacts)
        for res in results:
            window_start = max(0, res.start - 40)
            window_end = min(len(text), res.end + 40)
            surrounding = text[window_start:window_end]
            if self.context_regex.search(surrounding):
                res.score = 1.0
        return results


def build_analyzer_engine() -> AnalyzerEngine:
    """Builds and configures the Presidio AnalyzerEngine with custom Vietnamese recognizers."""
    analyzer = AnalyzerEngine()
    analyzer.registry.add_recognizer(VietnameseCccdRecognizer())
    analyzer.registry.add_recognizer(VietnamesePhoneRecognizer())
    analyzer.registry.add_recognizer(VietnameseBankAccountRecognizer())
    analyzer.registry.add_recognizer(VietnameseTaxIdRecognizer())
    analyzer.registry.add_recognizer(CardRecognizer())
    return analyzer


def get_operator_configs() -> dict:
    """Returns mapping of entity types to standard VAB stable placeholders."""
    return {
        "EMAIL_ADDRESS": OperatorConfig("replace", {"new_value": "<PII_EMAIL>"}),
        "PHONE_NUMBER": OperatorConfig("replace", {"new_value": "<PII_PHONE>"}),
        "VN_PHONE": OperatorConfig("replace", {"new_value": "<PII_PHONE>"}),
        "VN_CCCD": OperatorConfig("replace", {"new_value": "<PII_CCCD>"}),
        "VN_TAX_ID": OperatorConfig("replace", {"new_value": "<PII_TAX_ID>"}),
        "VN_BANK_ACCOUNT": OperatorConfig("replace", {"new_value": "<PII_ACCOUNT>"}),
        "IBAN_CODE": OperatorConfig("replace", {"new_value": "<PII_ACCOUNT>"}),
        "US_BANK_NUMBER": OperatorConfig("replace", {"new_value": "<PII_ACCOUNT>"}),
        "CREDIT_CARD": OperatorConfig("replace", {"new_value": "<PII_CARD>"}),
        "IP_ADDRESS": OperatorConfig("replace", {"new_value": "<PII_IP>"}),
    }


SUPPORTED_ENTITIES = list(get_operator_configs().keys())
