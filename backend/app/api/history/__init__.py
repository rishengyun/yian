from flask import Blueprint

history_bp = Blueprint('history', __name__)

from app.api.history import routes 