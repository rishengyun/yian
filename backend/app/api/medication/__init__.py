from flask import Blueprint

medication_bp = Blueprint('medication', __name__)

from . import routes 