import os
import subprocess
import tempfile
import time
from typing import Tuple

TIMEOUT_SECONDS = 10

def run_python(code: str, input_data: str) -> Tuple[str, float, str]:
    """Execute Python code with input. Returns (output, exec_time, error)."""
    with tempfile.NamedTemporaryFile(mode="w", suffix=".py", delete=False) as f:
        f.write(code)
        tmp_path = f.name

    try:
        start = time.time()
        result = subprocess.run(
            ["python3", tmp_path],
            input=input_data,
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SECONDS,
        )
        elapsed = round(time.time() - start, 3)
        if result.returncode != 0:
            return "", elapsed, result.stderr.strip()
        return result.stdout.strip(), elapsed, ""
    except subprocess.TimeoutExpired:
        return "", TIMEOUT_SECONDS, "Time Limit Exceeded"
    except Exception as e:
        return "", 0.0, str(e)
    finally:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass

def execute_code(language: str, code: str, input_data: str) -> Tuple[str, float, str]:
    """Execute code. For demo, only Python is fully supported."""
    if language.lower() != "python":
        return "", 0.0, f"{language} execution requires system dependencies"
    return run_python(code, input_data)
