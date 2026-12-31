"""Read by gunicorn on its own. With one worker and no threads, everybody would wait while the AI reads a photo (exams/ai.py)."""
threads = 4
timeout = 90
