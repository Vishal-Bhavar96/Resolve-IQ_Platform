import re
from typing import List, Dict, Any

class LogAnalyzer:
    """Parses raw incident logs, categorizes log levels, identifies error patterns, and aggregates frequencies."""

    LOG_LEVEL_PATTERN = r'\b(INFO|DEBUG|WARNING|WARN|ERROR|CRITICAL|FATAL)\b'
    TIMESTAMP_PATTERN = r'\b(\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})?)\b'

    @classmethod
    def parse_log(cls, log_text: str) -> Dict[str, Any]:
        if not log_text:
            return {
                "total_lines": 0,
                "log_levels": {"INFO": 0, "DEBUG": 0, "WARNING": 0, "ERROR": 0, "CRITICAL": 0},
                "grouped_errors": [],
                "first_seen": None,
                "last_seen": None,
                "extracted_request_ids": []
            }

        lines = log_text.splitlines()
        log_levels = {"INFO": 0, "DEBUG": 0, "WARNING": 0, "ERROR": 0, "CRITICAL": 0}
        error_counts: Dict[str, Dict[str, Any]] = {}
        timestamps = []
        request_ids = set()

        for idx, line in enumerate(lines):
            # Extract log level
            level_match = re.search(cls.LOG_LEVEL_PATTERN, line, re.IGNORECASE)
            level = "INFO"
            if level_match:
                raw_level = level_match.group(1).upper()
                if raw_level in ["WARN"]:
                    level = "WARNING"
                elif raw_level in ["FATAL"]:
                    level = "CRITICAL"
                elif raw_level in log_levels:
                    level = raw_level
                log_levels[level] = log_levels.get(level, 0) + 1

            # Extract timestamps
            ts_match = re.search(cls.TIMESTAMP_PATTERN, line)
            if ts_match:
                timestamps.append(ts_match.group(1))

            # Extract request ID
            req_match = re.search(r'req[_-]?id[:=]\s*([a-zA-Z0-9-]+)', line, re.IGNORECASE)
            if req_match:
                request_ids.add(req_match.group(1))

            # Group errors
            if level in ["ERROR", "CRITICAL"] or "timeout" in line.lower() or "exception" in line.lower() or "failed" in line.lower():
                # Normalize line for pattern matching
                clean_pattern = re.sub(r'\d+', '#', line)
                clean_pattern = re.sub(r'req[_-]?id[:=]\S+', '', clean_pattern)
                clean_pattern = clean_pattern.strip()

                if clean_pattern not in error_counts:
                    error_counts[clean_pattern] = {
                        "pattern": line.strip(),
                        "occurrences": 1,
                        "first_line": idx + 1,
                        "level": level
                    }
                else:
                    error_counts[clean_pattern]["occurrences"] += 1

        grouped_errors = sorted(list(error_counts.values()), key=lambda x: x["occurrences"], reverse=True)

        return {
            "total_lines": len(lines),
            "log_levels": log_levels,
            "grouped_errors": grouped_errors[:10],
            "first_seen": timestamps[0] if timestamps else None,
            "last_seen": timestamps[-1] if timestamps else None,
            "extracted_request_ids": list(request_ids)
        }
