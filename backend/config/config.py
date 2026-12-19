import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env from backend directory or root directory
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env')
load_dotenv(BASE_DIR.parent / '.env')

# Ensure instance directory exists with absolute path
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
INSTANCE_DIR = Path('/tmp/securemail-runtime')
INSTANCE_DIR.mkdir(parents=True, exist_ok=True)
DEFAULT_DB_PATH = (INSTANCE_DIR / 'securemail.db').resolve().as_posix()
DEFAULT_DB_URI = f"sqlite:///{DEFAULT_DB_PATH}"

class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'securemail-dev-secret-key-change-in-production-2026')
    # Always resolve relative sqlite URIs to absolute instance path
    _env_db = os.getenv('DATABASE_URL', '')
    SQLALCHEMY_DATABASE_URI = _env_db if (_env_db and not _env_db.endswith('securemail.db')) else DEFAULT_DB_URI
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    CORS_ORIGINS = os.getenv('CORS_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173').split(',')
    DEBUG = os.getenv('FLASK_DEBUG', 'False').lower() in ('true', '1', 't')

class DevelopmentConfig(Config):
    DEBUG = True

class ProductionConfig(Config):
    DEBUG = False

config_by_name = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig,
}

