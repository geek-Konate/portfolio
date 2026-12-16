FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app

RUN groupadd --gid 1001 appgroup && useradd --uid 1001 --gid 1001 --no-create-home appuser
COPY requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
COPY entrypoint.sh ./entrypoint.sh
RUN chmod 755 /app/entrypoint.sh && mkdir -p /app/uploads && chown -R appuser:appgroup /app
USER appuser
EXPOSE 8000
ENTRYPOINT ["/app/entrypoint.sh"]
