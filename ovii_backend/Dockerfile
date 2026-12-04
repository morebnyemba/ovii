# ovii_backend/Dockerfile
# --- Stage 1: Builder ---
# This stage installs dependencies into a virtual environment to keep the final image slim.
# Debian 13 "trixie": bullseye (Debian 11) is end-of-life and its security
# packages have been removed from deb.debian.org, so apt-get fails with 404s.
FROM python:3.11-slim-trixie AS builder

# Set environment variables to improve container-friendliness
ENV PYTHONDONTWRITEBYTECODE 1
ENV PYTHONUNBUFFERED 1

# Create and activate a virtual environment in a standard location
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:${PATH}"

# Install system dependencies required for Python packages (e.g., psycopg2 for PostgreSQL)
# Using --no-install-recommends keeps the image size down.
# Force IPv4 for apt: hosts without IPv6 routing fail to resolve/connect to
# Debian mirrors that publish IPv6-only (AAAA) records (e.g. Fastly-backed deb.debian.org).
RUN echo 'Acquire::ForceIPv4 "true";' > /etc/apt/apt.conf.d/99force-ipv4
RUN apt-get update && apt-get install -y --no-install-recommends \
    # build-essential is needed for compiling some Python packages with C extensions
    build-essential \
    # libpq-dev provides header files for PostgreSQL
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Copy only the requirements file to leverage Docker's layer caching
COPY requirements.txt .

# Install Python dependencies into the virtual environment.
# It's recommended to include psycopg2-binary in your requirements.txt
RUN pip install --no-cache-dir -r requirements.txt psycopg2-binary

# --- Stage 2: Final Application Image ---
# This stage creates the final, smaller image with the application and its dependencies.
FROM python:3.11-slim-trixie AS final

# Set environment variables
ENV PYTHONDONTWRITEBYTECODE 1
ENV PYTHONUNBUFFERED 1

# Create a non-root user and group for security
RUN groupadd --system app && useradd --system --gid app --create-home --home-dir /home/app app

# Copy the virtual environment from the builder stage
COPY --from=builder /opt/venv /opt/venv

# Set the PATH to use the virtual environment in the final image
ENV PATH="/opt/venv/bin:${PATH}"

# Install runtime dependencies
# su-exec is not available in Debian; use gosu if similar functionality is needed.
RUN echo 'Acquire::ForceIPv4 "true";' > /etc/apt/apt.conf.d/99force-ipv4
RUN apt-get update && apt-get install -y --no-install-recommends libpq5 && apt-get clean && rm -rf /var/lib/apt/lists/*

# Create and set the working directory
WORKDIR /home/app/web

# Copy the entrypoint script and make it executable
COPY ./entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

# Copy the application code.
# Use a .dockerignore file to exclude unnecessary files.
COPY . .


# Set the entrypoint script to be executed when the container starts.
ENTRYPOINT ["entrypoint.sh"]