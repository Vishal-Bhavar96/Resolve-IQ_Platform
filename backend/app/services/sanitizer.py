import re

SECRET_PATTERNS = [
    (r'(?i)(db[_-]?pass(word)?|pass(word)?|passwd|pwd|secret)\s*[:=]\s*["\']?([^"\'\s;]+)["\']?', r'\1: [REDACTED_SECRET]'),
    (r'(?i)(api[_-]?key|access[_-]?token|auth[_-]?token)\s*[:=]\s*["\']?([^"\'\s;]+)["\']?', r'\1: [REDACTED_KEY]'),
    (r'postgres://[^:]+:[^@]+@', 'postgres://[REDACTED_USER]:[REDACTED_PASSWORD]@'),
    (r'mysql://[^:]+:[^@]+@', 'mysql://[REDACTED_USER]:[REDACTED_PASSWORD]@'),
    (r'mongodb(\+srv)?://[^:]+:[^@]+@', 'mongodb\\1://[REDACTED_USER]:[REDACTED_PASSWORD]@'),
    (r'-----BEGIN (RSA|OPENSSH|EC|DSA) PRIVATE KEY-----[\s\S]*?-----END \1 PRIVATE KEY-----', '[REDACTED_PRIVATE_KEY]'),
    (r'eyJ[A-Za-z0-9-_=]+\.eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_.+/=]+', '[REDACTED_JWT_TOKEN]'),
]

def mask_sensitive_data(text: str) -> tuple[str, bool]:
    if not text:
        return "", False
    
    masked = text
    secrets_found = False

    for pattern, replacement in SECRET_PATTERNS:
        if re.search(pattern, masked):
            secrets_found = True
            masked = re.sub(pattern, replacement, masked)
            
    return masked, secrets_found
