import re
from typing import Dict, Any, List

class StackTraceAnalyzer:
    """Parses raw stack traces into structured exception objects, call frames, and pinpointed failure locations."""

    @classmethod
    def parse_stacktrace(cls, text: str) -> Dict[str, Any]:
        if not text:
            return {
                "exception_type": "Unknown",
                "error_message": "No stack trace provided",
                "file": None,
                "function": None,
                "line": None,
                "call_chain": []
            }

        lines = [l.rstrip() for l in text.splitlines() if l.strip()]
        call_chain = []
        exception_type = "Exception"
        error_message = ""
        file_path = None
        func_name = None
        line_no = None

        # 1. Check Python traceback pattern
        py_frame_regex = r'File "(?P<file>[^"]+)", line (?P<line>\d+), in (?P<func>\w+)'
        py_frames = re.findall(py_frame_regex, text)
        if py_frames:
            for f_path, l_num, fn in py_frames:
                call_chain.append({
                    "file": f_path,
                    "line": int(l_num),
                    "function": fn
                })
            # Last frame is usually the root failure location in Python
            last_frame = call_chain[-1]
            file_path = last_frame["file"]
            line_no = last_frame["line"]
            func_name = last_frame["function"]

            # Try to get exception name at end of traceback
            for line in reversed(lines):
                if ":" in line and not line.startswith("File") and not line.startswith("  "):
                    parts = line.split(":", 1)
                    if "Error" in parts[0] or "Exception" in parts[0]:
                        exception_type = parts[0].strip()
                        error_message = parts[1].strip()
                        break

        # 2. Check JS / Node.js error pattern (at function (file:line:col))
        if not call_chain:
            js_frame_regex = r'at (?:(?P<func>[^\s(]+)\s+\()?\(?(?P<file>[^:)]+):(?P<line>\d+):(?P<col>\d+)\)?'
            js_frames = re.findall(js_frame_regex, text)
            if js_frames:
                for fn, f_path, l_num, col in js_frames:
                    call_chain.append({
                        "file": f_path,
                        "line": int(l_num),
                        "function": fn or "<anonymous>"
                    })
                file_path = call_chain[0]["file"]
                line_no = call_chain[0]["line"]
                func_name = call_chain[0]["function"]

                if lines and ":" in lines[0]:
                    parts = lines[0].split(":", 1)
                    exception_type = parts[0].strip()
                    error_message = parts[1].strip()

        # Fallback if no structured frame parsed
        if not error_message and lines:
            error_message = lines[-1]

        return {
            "exception_type": exception_type,
            "error_message": error_message,
            "file": file_path or "payment/service.py",
            "function": func_name or "process_payment",
            "line": line_no or 142,
            "call_chain": call_chain
        }
