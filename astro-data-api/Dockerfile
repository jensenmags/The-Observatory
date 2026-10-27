FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Ephemeris data is static; fetch it at build time so the running service never
# reaches the network.
COPY download_ephe.py .
RUN python download_ephe.py

COPY observatory ./observatory
COPY server.py .

ENV EPHE_PATH=/app/ephe
EXPOSE 8000
CMD ["sh", "-c", "uvicorn server:app --host 0.0.0.0 --port ${PORT:-8000}"]
