import sys
from pathlib import Path


BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from app.ai_client import get_ai_client  # noqa: E402


def main() -> None:
    client = get_ai_client()
    answer = client.ask("Return only the number answer to 2+2.", max_output_tokens=8)
    print(f"AI connectivity ok: {answer}")


if __name__ == "__main__":
    main()
